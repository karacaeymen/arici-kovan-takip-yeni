import { z } from 'zod';

// Hava uyarısı değerlendirmesi (TODO.md T5.6). Saf fonksiyonlar: veritabanı, ağ ve saat yok; "şu
// an" parametre olarak gelir. Push gönderimini bilmez (`push-sender.service.ts`).
//
// Her arılık için yarının (tahminin saat dilimindeki takvim günü) günlük tahmini okunur ve şu üç
// olaydan biri varsa uyarı çıkar: don, sıcak dalgası, kuvvetli rüzgâr. Eşikler istemcideki
// `WEATHER_THRESHOLDS` ile aynıdır (`src/domain/weather/weather-signals.ts`; uzman incelemesi
// bekliyor); biri değişirse öteki de değişir. Don yalnızca kovanların açıldığı aylarda uyarılır
// (kışın don olağandır); arılığın iklim profili sunucuda okunmadığı için varsayılan Mart–Ekim.

export const ALERT_THRESHOLDS = Object.freeze({
  /** En düşük sıcaklık bu değer ve altındaysa don (°C). */
  frost: 0,
  /** En yüksek sıcaklık bu değer ve üzerindeyse sıcak dalgası (°C). */
  heat: 35,
  /** En yüksek rüzgâr hamlesi bu değer ve üzerindeyse kuvvetli rüzgâr (km/sa). */
  strongGust: 60,
});

/** Don uyarısının verildiği aylar (1–12), yarının ayına göre. */
export const FROST_ALERT_MONTHS: readonly number[] = Object.freeze([3, 4, 5, 6, 7, 8, 9, 10]);

/** Bundan eski tahminden uyarı çıkmaz (istemcideki `MAX_FORECAST_AGE_HOURS` ile aynı). */
export const MAX_FORECAST_AGE_HOURS = 24;

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

export type AlertKind = 'frost' | 'heat' | 'wind';

/** Uyarının dayandığı tahmin; `weather_cache.payload`'ın burada okunan kısmı. */
const forecastSchema = z.object({
  utcOffsetSeconds: z.number().int(),
  daily: z.array(
    z.object({
      date: z.iso.date(),
      temperatureMin: z.number().nullable(),
      temperatureMax: z.number().nullable(),
      windGustsMax: z.number().nullable(),
    }),
  ),
});

export interface ApiaryForecast {
  apiaryId: string;
  apiaryName: string;
  /** Önbellek kaydının ham içeriği; biçimi burada doğrulanır. */
  payload: unknown;
  /** Tahminin sağlayıcıdan alındığı an. */
  fetchedAt: Date;
}

export interface ApiaryAlert {
  apiaryId: string;
  apiaryName: string;
  kind: AlertKind;
  /** Uyarının günü (YYYY-AA-GG). */
  date: string;
  /** Olayın değeri: don ve sıcakta °C, rüzgârda km/sa. */
  value: number;
}

export type SkipReason = 'stale' | 'invalid' | 'no_tomorrow';

export type ApiaryEvaluation =
  { kind: 'evaluated'; alerts: ApiaryAlert[] } | { kind: 'skipped'; reason: SkipReason };

/** Bir arılığın yarınki uyarıları; tahmin eski, bozuk ya da yarını içermiyorsa atlanır. */
export function evaluateApiary(input: ApiaryForecast, now: Date): ApiaryEvaluation {
  if (now.getTime() - input.fetchedAt.getTime() > MAX_FORECAST_AGE_HOURS * HOUR_MS) {
    return { kind: 'skipped', reason: 'stale' };
  }
  const parsed = forecastSchema.safeParse(input.payload);
  if (!parsed.success) return { kind: 'skipped', reason: 'invalid' };

  const tomorrow = localDate(now, parsed.data.utcOffsetSeconds, 1);
  const day = parsed.data.daily.find((d) => d.date === tomorrow);
  if (!day) return { kind: 'skipped', reason: 'no_tomorrow' };

  const base = { apiaryId: input.apiaryId, apiaryName: input.apiaryName, date: day.date };
  const alerts: ApiaryAlert[] = [];
  const month = Number(day.date.slice(5, 7));
  const { temperatureMin: min, temperatureMax: max, windGustsMax: gust } = day;
  if (min !== null && min <= ALERT_THRESHOLDS.frost && FROST_ALERT_MONTHS.includes(month)) {
    alerts.push({ ...base, kind: 'frost', value: min });
  }
  if (max !== null && max >= ALERT_THRESHOLDS.heat)
    alerts.push({ ...base, kind: 'heat', value: max });
  if (gust !== null && gust >= ALERT_THRESHOLDS.strongGust) {
    alerts.push({ ...base, kind: 'wind', value: gust });
  }
  return { kind: 'evaluated', alerts };
}

/** `now`'dan `offsetDays` gün sonraki yerel takvim günü (YYYY-AA-GG). */
export function localDate(now: Date, utcOffsetSeconds: number, offsetDays = 0): string {
  return new Date(now.getTime() + utcOffsetSeconds * 1000 + offsetDays * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

/** Bildirim metni; bir kullanıcının bütün arılıklarındaki uyarılar tek bildirimde toplanır. */
export interface AlertMessage {
  title: string;
  body: string;
}

const KIND_ORDER: readonly AlertKind[] = ['frost', 'wind', 'heat'];
const KIND_LABEL: Record<AlertKind, string> = {
  frost: 'Don',
  wind: 'Kuvvetli rüzgâr',
  heat: 'Aşırı sıcak',
};
const UNIT: Record<AlertKind, string> = { frost: '°C', heat: '°C', wind: 'km/sa' };
/** Bir olay türünde adı yazılan en çok arılık; kalanlar "+N" olarak eklenir. */
export const MAX_NAMES_PER_KIND = 3;

/**
 * Uyarıları bildirim metnine çevirir; uyarı yoksa `null`. Örnek gövde:
 * "Don: Yayla (-2 °C), Dere (-1 °C). Kuvvetli rüzgâr: Tepe (65 km/sa)."
 * Metin sunucuda yazılır (push istemci çevirisinden geçmez); Türkçe tek dil.
 */
export function composeMessage(alerts: readonly ApiaryAlert[]): AlertMessage | null {
  if (alerts.length === 0) return null;
  const parts: string[] = [];
  for (const kind of KIND_ORDER) {
    const ofKind = alerts.filter((a) => a.kind === kind);
    if (ofKind.length === 0) continue;
    const sorted = [...ofKind].sort((a, b) => severity(kind, b.value) - severity(kind, a.value));
    const names = sorted
      .slice(0, MAX_NAMES_PER_KIND)
      .map((a) => `${a.apiaryName} (${Math.round(a.value)} ${UNIT[kind]})`);
    const rest = sorted.length - MAX_NAMES_PER_KIND;
    parts.push(`${KIND_LABEL[kind]}: ${names.join(', ')}${rest > 0 ? ` +${rest}` : ''}.`);
  }
  return { title: 'Yarın için hava uyarısı', body: parts.join(' ') };
}

/** Büyük olan daha ciddi: donda daha soğuk, öbürlerinde daha yüksek değer. */
const severity = (kind: AlertKind, value: number) => (kind === 'frost' ? -value : value);
