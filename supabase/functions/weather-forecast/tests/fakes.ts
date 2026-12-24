import type { Clock } from '../../_shared/clock.ts';
import { createLogger, type Logger } from '../../_shared/observability/logger.ts';
import type { WeatherForecast } from '../providers/weather-provider.ts';
import type {
  WeatherCacheRepository,
  WeatherCacheRow,
} from '../repositories/weather-cache.repository.ts';

/** Test yardımcıları: bellek içi önbellek tablosu, log yakalayıcı ve küçük bir örnek tahmin. */

export function memoryCacheRepository(initial: WeatherCacheRow[] = []) {
  const rows = new Map(initial.map((row) => [`${row.provider}|${row.key}`, row]));
  const repository: WeatherCacheRepository = {
    find: (provider, key) => Promise.resolve(rows.get(`${provider}|${key}`) ?? null),
    save: (row) => {
      rows.set(`${row.provider}|${row.key}`, row);
      return Promise.resolve();
    },
  };
  return { repository, rows };
}

export function captureLogger(clock: Clock): { logger: Logger; lines: Record<string, unknown>[] } {
  const lines: Record<string, unknown>[] = [];
  const logger = createLogger(
    { function: 'weather-forecast' },
    { clock, sink: (_level, line) => lines.push(JSON.parse(line)) },
  );
  return { logger, lines };
}

/** 2026-12-24 öğlen (Türkiye) itibarıyla üç saatlik, iki günlük tahmin. */
export function sampleForecast(overrides: Partial<WeatherForecast> = {}): WeatherForecast {
  const hour = (time: string, temperature: number) => ({
    time,
    temperature,
    precipitationProbability: 10,
    precipitation: 0,
    weatherCode: 3,
    windSpeed: 9,
    windGusts: 18,
  });
  const day = (date: string, temperatureMax: number) => ({
    date,
    weatherCode: 3,
    temperatureMax,
    temperatureMin: -2,
    precipitationSum: 0,
    precipitationProbabilityMax: 10,
    windSpeedMax: 12,
    windGustsMax: 25,
    sunrise: `${date}T04:22:00.000Z`,
    sunset: `${date}T13:51:00.000Z`,
  });
  return {
    timezone: 'Europe/Istanbul',
    utcOffsetSeconds: 10800,
    current: {
      time: '2026-12-24T09:00:00.000Z',
      temperature: 4.6,
      apparentTemperature: 0.9,
      relativeHumidity: 71,
      precipitation: 0,
      weatherCode: 3,
      windSpeed: 11.5,
      windGusts: 24.8,
      windDirection: 252,
      isDay: true,
    },
    hourly: [
      hour('2026-12-24T09:00:00.000Z', 4.6),
      hour('2026-12-24T10:00:00.000Z', 5.1),
      hour('2026-12-24T11:00:00.000Z', 5.4),
    ],
    daily: [day('2026-12-24', 6.1), day('2026-12-25', 3.4)],
    ...overrides,
  };
}
