import { z } from 'zod';

import { timestampSchema } from '../shared/timestamps';

// `weather-forecast` Edge Function'ının yanıtı (TODO.md T5.1–T5.2). Sözleşmenin kaynağı:
// `supabase/functions/weather-forecast/providers/weather-provider.ts` (tahmin) ve
// `services/forecast.service.ts` (`ForecastResult`). Sunucu tarafı değişirse buradaki şema da
// değişir.
//
// Birimler metriktir: sıcaklık °C, yağış mm, olasılık %, rüzgâr km/sa, yön derece. `time` ve gün
// doğumu/batımı UTC anlarıdır; `date`, tahminin saat dilimindeki (`timezone`, şimdilik
// `Europe/Istanbul`) takvim günüdür. `weatherCode` WMO 4677 kodudur. Sağlayıcının vermediği değer
// `null`'dır.

const value = z.number().nullable();
const instant = z.iso.datetime({ offset: true });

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

/** `GET /weather-forecast/:apiaryId` yanıtı. */
export const forecastResultSchema = z.object({
  apiaryId: z.string().min(1),
  provider: z.string().min(1),
  /** Tahminin sağlayıcıdan alındığı an; ekranda "güncellenme zamanı" budur. */
  fetchedAt: timestampSchema,
  /** Sunucudaki önbellek kaydının tazeliğini yitirdiği an. */
  expiresAt: timestampSchema,
  /** Sağlayıcıya ulaşılamadığı için sunucu süresi dolmuş kaydı döndürdüyse `true`. */
  stale: z.boolean(),
  forecast: weatherForecastSchema,
});

export type CurrentWeather = z.infer<typeof currentWeatherSchema>;
export type HourlyWeather = z.infer<typeof hourlyWeatherSchema>;
export type DailyWeather = z.infer<typeof dailyWeatherSchema>;
export type WeatherForecast = z.infer<typeof weatherForecastSchema>;
export type ForecastResult = z.infer<typeof forecastResultSchema>;
