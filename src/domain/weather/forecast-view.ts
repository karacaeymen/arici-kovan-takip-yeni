import type { CalendarDate, Timestamp } from '../shared/timestamps';

import { type ConditionView, weatherConditionOf } from './weather-condition';
import type { ForecastResult } from './weather-forecast';

// Tahminin ekranda gösterilen hâli (TODO.md T5.2). Saf fonksiyon: "şu an" parametre olarak gelir.
// Saatler ve "bugün" tahminin saat dilimindedir. Çevrimdışıyken son tahmin eski olabileceği için
// geçmiş saatler ve günler atılır, eskimiş "şu an" değerinin yerine o saatin tahmini kullanılır.

const HOUR_MS = 3_600_000;
/** "Şu an" değerleri bundan eskiyse gösterilmez. */
const MAX_CURRENT_AGE_MS = 2 * HOUR_MS;
/** Saatlik listede gösterilen saat sayısı. */
const HOURS_SHOWN = 24;

const WEEKDAYS = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
] as const;

export interface CurrentView extends ConditionView {
  temperature: number | null;
  apparentTemperature: number | null;
  relativeHumidity: number | null;
  precipitation: number | null;
  windSpeed: number | null;
  windGusts: number | null;
}

export interface HourView extends ConditionView {
  time: Timestamp;
  /** Tahminin saat dilimindeki saat, ör. "15:00". */
  clock: string;
  temperature: number | null;
  precipitationProbability: number | null;
}

export interface DayView extends ConditionView {
  date: CalendarDate;
  weekday: (typeof WEEKDAYS)[number];
  isToday: boolean;
  temperatureMax: number | null;
  temperatureMin: number | null;
  precipitationProbabilityMax: number | null;
  windSpeedMax: number | null;
}

export interface ForecastView {
  /** Tahminin alındığı an, tahminin saat diliminde. */
  updatedAt: { date: CalendarDate; clock: string };
  current: CurrentView | null;
  today: DayView | null;
  /** İçinde bulunulan saatten başlayarak. */
  hours: HourView[];
  /** Bugünden başlayarak. */
  days: DayView[];
}

/** Bugüne ait hiçbir değer kalmadıysa (tahmin çok eski) `null`. */
export function toForecastView(result: ForecastResult, now: Date): ForecastView | null {
  const { forecast } = result;
  const nowMs = now.getTime();
  const local = (ms: number) => {
    const iso = new Date(ms + forecast.utcOffsetSeconds * 1000).toISOString();
    return { date: iso.slice(0, 10), clock: iso.slice(11, 16) };
  };
  const todayDate = local(nowMs).date;

  const isDayAt = (ms: number): boolean | null => {
    const day = forecast.daily.find(({ date }) => date === local(ms).date);
    if (!day?.sunrise || !day.sunset) return null;
    return ms >= Date.parse(day.sunrise) && ms < Date.parse(day.sunset);
  };

  const upcoming = forecast.hourly.filter((hour) => Date.parse(hour.time) + HOUR_MS > nowMs);
  const hours = upcoming.slice(0, HOURS_SHOWN).map((hour): HourView => {
    const ms = Date.parse(hour.time);
    return {
      time: hour.time,
      clock: local(ms).clock,
      temperature: hour.temperature,
      precipitationProbability: hour.precipitationProbability,
      ...weatherConditionOf(hour.weatherCode, isDayAt(ms)),
    };
  });

  const days = forecast.daily
    .filter(({ date }) => date >= todayDate)
    .map((day): DayView => ({
      date: day.date,
      weekday: WEEKDAYS[new Date(`${day.date}T00:00:00Z`).getUTCDay()]!,
      isToday: day.date === todayDate,
      temperatureMax: day.temperatureMax,
      temperatureMin: day.temperatureMin,
      precipitationProbabilityMax: day.precipitationProbabilityMax,
      windSpeedMax: day.windSpeedMax,
      ...weatherConditionOf(day.weatherCode),
    }));

  const observed = forecast.current;
  const thisHour = upcoming.find((hour) => Date.parse(hour.time) <= nowMs);
  let current: CurrentView | null = null;
  if (observed && nowMs - Date.parse(observed.time) < MAX_CURRENT_AGE_MS) {
    current = {
      temperature: observed.temperature,
      apparentTemperature: observed.apparentTemperature,
      relativeHumidity: observed.relativeHumidity,
      precipitation: observed.precipitation,
      windSpeed: observed.windSpeed,
      windGusts: observed.windGusts,
      ...weatherConditionOf(observed.weatherCode, observed.isDay),
    };
  } else if (thisHour) {
    current = {
      temperature: thisHour.temperature,
      apparentTemperature: null,
      relativeHumidity: null,
      precipitation: thisHour.precipitation,
      windSpeed: thisHour.windSpeed,
      windGusts: thisHour.windGusts,
      ...weatherConditionOf(thisHour.weatherCode, isDayAt(nowMs)),
    };
  }

  const today = days.find((day) => day.isToday) ?? null;
  if (!current && !today) return null;
  return { updatedAt: local(Date.parse(result.fetchedAt)), current, today, hours, days };
}
