import { type CalendarDate, calendarDateOf, compareCalendarDates } from '../shared/timestamps';

import type { DailyWeather, ForecastResult, HourlyWeather } from './weather-forecast';

// Hava tahminini takvim kurallarının okuduğu sinyallere çevirir (TODO.md T5.3). Saf fonksiyonlar:
// saat okunmaz, "şu an" parametre olarak gelir.
//
// Her gün için: kovan açmaya (denetim) uygun mu, uygun değilse neden (yağış, soğuk, rüzgâr); don,
// sıcak dalgası ve kuvvetli rüzgâr var mı. Eşikler `WEATHER_THRESHOLDS`'tadır; arıcılık
// kaynaklarındaki genel kabule göre seçildi, uzman incelemesi bekliyor (`docs/icerik/README.md`).
//
// Kovan açmaya uygunluk saatlik tahminden (48 saat) hesaplanır: günün 10:00–16:00 (tahminin saat
// dilimi) saatlerinden en az birinde sıcaklık yeterli, yağış yok ve rüzgâr sakinse gün uygundur.
// Saatlik veri olmayan günlerde günlük değerler kullanılır (en yüksek sıcaklık, toplam yağış ve en
// yüksek yağış olasılığı, en yüksek rüzgâr). Bir değer bilinmiyorsa o koşul engel sayılmaz; ama
// sıcaklık bilinmiyorsa ve başka engel yoksa uygunluk `null`'dır (bilinmiyor).
//
// Günler "bugün"den başlar: bugünden önceki günler atılır. Bugün cihazın yerel takvim günüdür
// (`calendarDateOf`), kural bağlamıyla aynı; tahminin günleri `timezone` diliminin günleridir
// (Türkiye'de ikisi aynıdır). Tahmin `MAX_FORECAST_AGE_HOURS`'tan eskiyse sinyal üretilmez.

export const WEATHER_THRESHOLDS = Object.freeze({
  /** Kovan açmak için gereken en düşük sıcaklık (°C). */
  inspectionMinTemperature: 15,
  /** Kovan açmak için rüzgârın bu hızın altında olması gerekir (km/sa). */
  inspectionMaxWind: 25,
  /** Bu olasılık ve üzeri yağışlı sayılır (%). */
  rainProbability: 60,
  /** Saatlik: bu miktar ve üzeri yağışlı sayılır (mm). */
  rainHourly: 0.2,
  /** Günlük: bu toplam ve üzeri yağışlı sayılır (mm). */
  rainDaily: 1,
  /** En düşük sıcaklık bu değer ve altındaysa don (°C). */
  frost: 0,
  /** En yüksek sıcaklık bu değer ve üzerindeyse sıcak dalgası (°C). */
  heat: 35,
  /** En yüksek rüzgâr hamlesi bu değer ve üzerindeyse kuvvetli rüzgâr (km/sa). */
  strongGust: 60,
});

/** Kovan açmanın değerlendirildiği saatler (tahminin saat dilimine göre, 10:00–16:00 dahil). */
export const INSPECTION_HOURS = Object.freeze({ from: 10, to: 16 });

/** Bundan eski tahminden sinyal üretilmez. */
export const MAX_FORECAST_AGE_HOURS = 24;

const HOUR_MS = 3_600_000;

export type InspectionBlocker = 'rain' | 'cold' | 'wind';

export interface DayWeatherSignal {
  readonly date: CalendarDate;
  readonly temperatureMin: number | null;
  readonly temperatureMax: number | null;
  readonly windGustsMax: number | null;
  /** Kovan açmaya uygun mu; bilinmiyorsa `null`. */
  readonly inspectionSuitable: boolean | null;
  /** Uygun değilse nedenleri (yağış, soğuk, rüzgâr sırasıyla); uygunsa boş. */
  readonly inspectionBlockers: readonly InspectionBlocker[];
  /** Uygunluk saatlik mi günlük tahminden mi hesaplandı. */
  readonly inspectionSource: 'hourly' | 'daily';
  /** Kovan açmaya en uygun saatteki değerler (saatlikte o saat, günlükte günün değerleri). */
  readonly inspectionTemperature: number | null;
  readonly inspectionWind: number | null;
  readonly frost: boolean;
  readonly heat: boolean;
  readonly strongWind: boolean;
}

export interface WeatherSignals {
  /** Tahminin sağlayıcıdan alındığı an. */
  readonly fetchedAt: string;
  /** Bugünden başlayarak, tarih sırasıyla. */
  readonly days: readonly DayWeatherSignal[];
}

interface Conditions {
  temperature: number | null;
  wind: number | null;
  rainy: boolean;
}

const BLOCKER_ORDER: readonly InspectionBlocker[] = ['rain', 'cold', 'wind'];

function blockersOf({ temperature, wind, rainy }: Conditions): InspectionBlocker[] {
  const { inspectionMinTemperature, inspectionMaxWind } = WEATHER_THRESHOLDS;
  const blockers = new Set<InspectionBlocker>();
  if (rainy) blockers.add('rain');
  if (temperature !== null && temperature < inspectionMinTemperature) blockers.add('cold');
  if (wind !== null && wind >= inspectionMaxWind) blockers.add('wind');
  return BLOCKER_ORDER.filter((blocker) => blockers.has(blocker));
}

const atLeast = (value: number | null, threshold: number) => value !== null && value >= threshold;

/** Saatin tahminin saat dilimindeki günü ve saati. */
function localTime(time: string, utcOffsetSeconds: number): { date: CalendarDate; hour: number } {
  const local = new Date(new Date(time).getTime() + utcOffsetSeconds * 1000);
  return { date: local.toISOString().slice(0, 10), hour: local.getUTCHours() };
}

interface Suitability {
  suitable: boolean | null;
  blockers: InspectionBlocker[];
  temperature: number | null;
  wind: number | null;
}

function judge(conditions: Conditions): Suitability {
  const blockers = blockersOf(conditions);
  const suitable = blockers.length > 0 ? false : conditions.temperature === null ? null : true;
  return { suitable, blockers, temperature: conditions.temperature, wind: conditions.wind };
}

/**
 * Saatlerden en uygunu: engelsiz ve sıcaklığı bilinen ilk saat; yoksa en az engelli ilk saat.
 * Sıcaklığı bilinmeyen saat yalnızca başka saat yoksa kullanılır.
 */
function judgeHours(hours: readonly HourlyWeather[]): Suitability {
  const { rainProbability, rainHourly } = WEATHER_THRESHOLDS;
  const judged = hours.map((hour) =>
    judge({
      temperature: hour.temperature,
      wind: hour.windSpeed,
      rainy:
        atLeast(hour.precipitationProbability, rainProbability) ||
        atLeast(hour.precipitation, rainHourly),
    }),
  );
  const rank = (s: Suitability) => (s.suitable === true ? 0 : s.suitable === null ? 1 : 2);
  return judged.reduce((best, next) =>
    rank(next) < rank(best) ||
    (rank(next) === 2 && rank(best) === 2 && next.blockers.length < best.blockers.length)
      ? next
      : best,
  );
}

function judgeDay(day: DailyWeather): Suitability {
  const { rainProbability, rainDaily } = WEATHER_THRESHOLDS;
  return judge({
    temperature: day.temperatureMax,
    wind: day.windSpeedMax,
    rainy:
      atLeast(day.precipitationProbabilityMax, rainProbability) ||
      atLeast(day.precipitationSum, rainDaily),
  });
}

/** Tahminin `now` anındaki yaşı (saat). */
export function forecastAgeHours(fetchedAt: string, now: Date): number {
  return (now.getTime() - new Date(fetchedAt).getTime()) / HOUR_MS;
}

/**
 * Tahminden günlük sinyaller. Tahmin yoksa, `MAX_FORECAST_AGE_HOURS`'tan eskiyse ya da bugünden
 * sonrasına ait gün kalmadıysa `null`.
 */
export function computeWeatherSignals(
  result: ForecastResult | null,
  now: Date,
): WeatherSignals | null {
  if (!result || forecastAgeHours(result.fetchedAt, now) > MAX_FORECAST_AGE_HOURS) return null;
  const { forecast } = result;
  const today = calendarDateOf(now);

  const daytimeHours = new Map<CalendarDate, HourlyWeather[]>();
  for (const hour of forecast.hourly) {
    const { date, hour: local } = localTime(hour.time, forecast.utcOffsetSeconds);
    if (local < INSPECTION_HOURS.from || local > INSPECTION_HOURS.to) continue;
    const list = daytimeHours.get(date);
    if (list) list.push(hour);
    else daytimeHours.set(date, [hour]);
  }

  const { frost, heat, strongGust } = WEATHER_THRESHOLDS;
  const days = forecast.daily
    .filter((day) => compareCalendarDates(day.date, today) >= 0)
    .sort((a, b) => compareCalendarDates(a.date, b.date))
    .map((day): DayWeatherSignal => {
      const hours = daytimeHours.get(day.date);
      const suitability = hours ? judgeHours(hours) : judgeDay(day);
      return Object.freeze({
        date: day.date,
        temperatureMin: day.temperatureMin,
        temperatureMax: day.temperatureMax,
        windGustsMax: day.windGustsMax,
        inspectionSuitable: suitability.suitable,
        inspectionBlockers: Object.freeze(suitability.blockers),
        inspectionSource: hours ? 'hourly' : 'daily',
        inspectionTemperature: suitability.temperature,
        inspectionWind: suitability.wind,
        frost: day.temperatureMin !== null && day.temperatureMin <= frost,
        heat: atLeast(day.temperatureMax, heat),
        strongWind: atLeast(day.windGustsMax, strongGust),
      });
    });

  if (days.length === 0) return null;
  return Object.freeze({ fetchedAt: result.fetchedAt, days: Object.freeze(days) });
}

/** Sinyallerin `from` ile `to` arasındaki (ikisi de dahil) günleri. */
export function signalsBetween(
  signals: WeatherSignals,
  from: CalendarDate,
  to: CalendarDate,
): readonly DayWeatherSignal[] {
  return signals.days.filter(
    (day) => compareCalendarDates(day.date, from) >= 0 && compareCalendarDates(day.date, to) <= 0,
  );
}
