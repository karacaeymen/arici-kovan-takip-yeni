import { z } from 'zod';

import { type Config, getConfig } from '../../_shared/config.ts';
import { createOpenMeteoProvider } from './open-meteo.provider.ts';

/**
 * Sağlayıcıdan bağımsız hava tahmini. Her sağlayıcı kendi yanıtını bu biçime çevirir; önbellekte
 * ve istemciye giden yanıtta bu biçim saklanır.
 *
 * Birimler her zaman metriktir: sıcaklık °C, yağış mm, olasılık %, rüzgâr km/sa, yön derece.
 * `time` ve gün doğumu/batımı UTC anlarıdır (ISO 8601); `date`, `timezone` saat dilimindeki
 * takvim günüdür (YYYY-AA-GG). `weatherCode` WMO 4677 hava kodudur (0–99); WMO dışı kod kullanan
 * sağlayıcı kendi kodunu buna eşler. Sağlayıcının vermediği değer `null`'dır.
 */
const value = z.number().nullable();
const instant = z.iso.datetime();

export const currentWeatherSchema = z.object({
  time: instant,
  temperature: value,
  apparentTemperature: value,
  relativeHumidity: value,
  precipitation: value,
  weatherCode: value,
  windSpeed: value,
  windGusts: value,
  windDirection: value,
  isDay: z.boolean().nullable(),
});

export const hourlyWeatherSchema = z.object({
  time: instant,
  temperature: value,
  precipitationProbability: value,
  precipitation: value,
  weatherCode: value,
  windSpeed: value,
  windGusts: value,
});

export const dailyWeatherSchema = z.object({
  date: z.iso.date(),
  weatherCode: value,
  temperatureMax: value,
  temperatureMin: value,
  precipitationSum: value,
  precipitationProbabilityMax: value,
  windSpeedMax: value,
  windGustsMax: value,
  sunrise: instant.nullable(),
  sunset: instant.nullable(),
});

export const weatherForecastSchema = z.object({
  timezone: z.string().min(1),
  utcOffsetSeconds: z.number().int(),
  current: currentWeatherSchema.nullable(),
  hourly: z.array(hourlyWeatherSchema),
  daily: z.array(dailyWeatherSchema),
});

export type CurrentWeather = z.infer<typeof currentWeatherSchema>;
export type HourlyWeather = z.infer<typeof hourlyWeatherSchema>;
export type DailyWeather = z.infer<typeof dailyWeatherSchema>;
export type WeatherForecast = z.infer<typeof weatherForecastSchema>;

/** Tahminin istendiği nokta ve kapsam. Kapsamı servis belirler, sağlayıcı uygular. */
export interface ForecastRequest {
  latitude: number;
  longitude: number;
  /** IANA saat dilimi; günlük değerler bu dilimin günlerine göre hesaplanır. */
  timezone: string;
  /** Şu anki saatten başlayarak kaç saatlik tahmin. */
  hours: number;
  /** Bugünden başlayarak kaç günlük tahmin. */
  days: number;
}

/** Bütün hava sağlayıcılarının uyguladığı arayüz. Hata durumunda Promise reddedilir. */
export interface WeatherProvider {
  /** Kayıttaki adı; önbellek kayıtları bu adla ayrılır. */
  readonly name: string;
  fetchForecast(request: ForecastRequest): Promise<WeatherForecast>;
}

/**
 * Kayıtlı sağlayıcılar. Yeni sağlayıcı eklemek için `providers/<ad>.provider.ts` yazılır ve buraya
 * tek satır eklenir; route ve servisler değişmez. Hangisinin kullanılacağı `WEATHER_PROVIDER`
 * ortam değişkeniyle seçilir (`_shared/config.ts`).
 */
const registry: Record<string, () => WeatherProvider> = {
  'open-meteo': () => createOpenMeteoProvider(),
};

export const weatherProviderNames = (): string[] => Object.keys(registry);

/** Adı verilen sağlayıcıyı kurar; kayıtta yoksa hata fırlatır (yanlış yapılandırma). */
export function resolveWeatherProvider(name: string): WeatherProvider {
  const create = Object.hasOwn(registry, name) ? registry[name] : undefined;
  if (!create) {
    throw new Error(
      `Bilinmeyen hava sağlayıcısı: "${name}". Kayıtlı olanlar: ${weatherProviderNames().join(', ')}`,
    );
  }
  return create();
}

/** Yapılandırmadaki hava kaynağı: seçili sağlayıcı ve verisinin önbellekte kalma süresi. */
export interface WeatherSource {
  provider: WeatherProvider;
  cacheTtlMs: number;
}

/**
 * `WEATHER_PROVIDER` ve `WEATHER_CACHE_TTL_MINUTES` değerlerini okur. Katman kuralına göre
 * (`eslint.config.js`, §1.4) `_shared/config.ts`'i servisler değil sağlayıcılar import eder; bu
 * yüzden yapılandırma burada okunur, servis süreyi ve sağlayıcıyı parametre olarak alır.
 */
export function loadWeatherSource(
  config: Pick<Config, 'WEATHER_PROVIDER' | 'WEATHER_CACHE_TTL_MINUTES'> = getConfig(),
): WeatherSource {
  return {
    provider: resolveWeatherProvider(config.WEATHER_PROVIDER),
    cacheTtlMs: config.WEATHER_CACHE_TTL_MINUTES * 60_000,
  };
}
