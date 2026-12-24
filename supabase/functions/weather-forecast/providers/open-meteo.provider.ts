import { z } from 'zod';

import type { ForecastRequest, WeatherForecast, WeatherProvider } from './weather-provider.ts';

/** Open-Meteo Forecast API (https://open-meteo.com/en/docs). Ücretsiz katman API anahtarı istemez. */
export const OPEN_METEO_FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

// İstenen değişkenler bu şemalardan türetilir (`time` dışındaki alanlar). `timeformat=unixtime`:
// bütün zamanlar UTC saniyesidir; günlük `time` yerel gün başlangıcıdır.
const value = z.number().nullable().optional();
const series = z.array(z.number().nullable()).optional();

const currentSchema = z.object({
  time: z.number(),
  temperature_2m: value,
  apparent_temperature: value,
  relative_humidity_2m: value,
  precipitation: value,
  weather_code: value,
  wind_speed_10m: value,
  wind_gusts_10m: value,
  wind_direction_10m: value,
  is_day: value,
});

const hourlySchema = z.object({
  time: z.array(z.number()),
  temperature_2m: series,
  precipitation_probability: series,
  precipitation: series,
  weather_code: series,
  wind_speed_10m: series,
  wind_gusts_10m: series,
});

const dailySchema = z.object({
  time: z.array(z.number()),
  weather_code: series,
  temperature_2m_max: series,
  temperature_2m_min: series,
  precipitation_sum: series,
  precipitation_probability_max: series,
  wind_speed_10m_max: series,
  wind_gusts_10m_max: series,
  sunrise: series,
  sunset: series,
});

const responseSchema = z.object({
  timezone: z.string().min(1),
  utc_offset_seconds: z.number().int(),
  current: currentSchema.optional(),
  hourly: hourlySchema,
  daily: dailySchema,
});

const variables = (schema: z.ZodObject) =>
  Object.keys(schema.shape)
    .filter((key) => key !== 'time')
    .join(',');

export interface OpenMeteoOptions {
  fetch?: typeof fetch;
  baseUrl?: string;
  timeoutMs?: number;
}

export function createOpenMeteoProvider(options: OpenMeteoOptions = {}): WeatherProvider {
  const { fetch: doFetch = fetch, baseUrl = OPEN_METEO_FORECAST_URL, timeoutMs = 8000 } = options;
  return {
    name: 'open-meteo',
    async fetchForecast(request) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await doFetch(buildOpenMeteoUrl(baseUrl, request), {
          signal: controller.signal,
        });
        const body: unknown = await res.json().catch(() => null);
        if (!res.ok) {
          const reason = (body as { reason?: unknown } | null)?.reason;
          throw new Error(`Open-Meteo ${res.status}: ${typeof reason === 'string' ? reason : ''}`);
        }
        const parsed = responseSchema.safeParse(body);
        if (!parsed.success) throw new Error('Open-Meteo yanıtı beklenen biçimde değil.');
        return normalizeOpenMeteo(parsed.data);
      } finally {
        clearTimeout(timer);
      }
    },
  };
}

export function buildOpenMeteoUrl(baseUrl: string, request: ForecastRequest): string {
  const url = new URL(baseUrl);
  url.search = new URLSearchParams({
    latitude: String(request.latitude),
    longitude: String(request.longitude),
    current: variables(currentSchema),
    hourly: variables(hourlySchema),
    daily: variables(dailySchema),
    timezone: request.timezone,
    forecast_hours: String(request.hours),
    forecast_days: String(request.days),
    timeformat: 'unixtime',
    temperature_unit: 'celsius',
    wind_speed_unit: 'kmh',
    precipitation_unit: 'mm',
  }).toString();
  return url.toString();
}

type OpenMeteoResponse = z.infer<typeof responseSchema>;

const iso = (unixSeconds: number) => new Date(unixSeconds * 1000).toISOString();
const isoOrNull = (unixSeconds: number | null | undefined) =>
  unixSeconds == null ? null : iso(unixSeconds);
const at = (values: (number | null)[] | undefined, i: number) => values?.[i] ?? null;

/** Open-Meteo yanıtını sağlayıcıdan bağımsız biçime çevirir (birimler istekte metrik seçilir). */
export function normalizeOpenMeteo(raw: OpenMeteoResponse): WeatherForecast {
  const { current, hourly, daily } = raw;
  const offset = raw.utc_offset_seconds;
  return {
    timezone: raw.timezone,
    utcOffsetSeconds: offset,
    current: current
      ? {
          time: iso(current.time),
          temperature: current.temperature_2m ?? null,
          apparentTemperature: current.apparent_temperature ?? null,
          relativeHumidity: current.relative_humidity_2m ?? null,
          precipitation: current.precipitation ?? null,
          weatherCode: current.weather_code ?? null,
          windSpeed: current.wind_speed_10m ?? null,
          windGusts: current.wind_gusts_10m ?? null,
          windDirection: current.wind_direction_10m ?? null,
          isDay: current.is_day == null ? null : current.is_day === 1,
        }
      : null,
    hourly: hourly.time.map((time, i) => ({
      time: iso(time),
      temperature: at(hourly.temperature_2m, i),
      precipitationProbability: at(hourly.precipitation_probability, i),
      precipitation: at(hourly.precipitation, i),
      weatherCode: at(hourly.weather_code, i),
      windSpeed: at(hourly.wind_speed_10m, i),
      windGusts: at(hourly.wind_gusts_10m, i),
    })),
    daily: daily.time.map((time, i) => ({
      // Günlük `time` yerel gece yarısıdır; ofset eklenince UTC tarihi yerel takvim günü olur.
      date: iso(time + offset).slice(0, 10),
      weatherCode: at(daily.weather_code, i),
      temperatureMax: at(daily.temperature_2m_max, i),
      temperatureMin: at(daily.temperature_2m_min, i),
      precipitationSum: at(daily.precipitation_sum, i),
      precipitationProbabilityMax: at(daily.precipitation_probability_max, i),
      windSpeedMax: at(daily.wind_speed_10m_max, i),
      windGustsMax: at(daily.wind_gusts_10m_max, i),
      sunrise: isoOrNull(at(daily.sunrise, i)),
      sunset: isoOrNull(at(daily.sunset, i)),
    })),
  };
}
