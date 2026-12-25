import type {
  DailyWeather,
  ForecastResult,
  HourlyWeather,
} from '../domain/weather/weather-forecast';
import type { DayWeatherSignal, WeatherSignals } from '../domain/weather/weather-signals';
import { addCalendarDays } from '../domain/treatment/withdrawal-period';

import { IDS } from './domain-fixtures';

// Hava tahmini ve sinyal testleri için kurucular (TODO.md T5.2–T5.3). Varsayılan gün kovan açmaya
// uygundur (22 °C, kuru, sakin); testler yalnızca değiştirdiği alanları verir. Saatler Türkiye
// saatine göredir (UTC+3): `hourly('2027-05-10', 12)` yerel 12:00'dir.

export const TURKEY_OFFSET_SECONDS = 10_800;

export function daily(date: string, overrides: Partial<DailyWeather> = {}): DailyWeather {
  return {
    date,
    weatherCode: 1,
    temperatureMax: 22,
    temperatureMin: 10,
    precipitationSum: 0,
    precipitationProbabilityMax: 10,
    windSpeedMax: 12,
    windGustsMax: 25,
    sunrise: `${addCalendarDays(date, -1)}T23:00:00Z`,
    sunset: `${date}T16:30:00Z`,
    ...overrides,
  };
}

/** `date` gününün yerel `hour` saati (Türkiye). */
export function hourly(
  date: string,
  hour: number,
  overrides: Partial<HourlyWeather> = {},
): HourlyWeather {
  const time = new Date(Date.parse(`${date}T00:00:00Z`) + (hour - 3) * 3_600_000).toISOString();
  return {
    time,
    temperature: 20,
    precipitationProbability: 5,
    precipitation: 0,
    weatherCode: 1,
    windSpeed: 10,
    windGusts: 20,
    ...overrides,
  };
}

export function forecastResult(
  options: {
    daily?: DailyWeather[];
    hourly?: HourlyWeather[];
    fetchedAt?: string;
    expiresAt?: string;
    stale?: boolean;
    apiaryId?: string;
  } = {},
): ForecastResult {
  const fetchedAt = options.fetchedAt ?? '2027-05-10T09:00:00.000Z';
  return {
    apiaryId: options.apiaryId ?? IDS.apiary,
    provider: 'open-meteo',
    fetchedAt,
    expiresAt: options.expiresAt ?? new Date(Date.parse(fetchedAt) + 3_600_000).toISOString(),
    stale: options.stale ?? false,
    forecast: {
      timezone: 'Europe/Istanbul',
      utcOffsetSeconds: TURKEY_OFFSET_SECONDS,
      current: null,
      hourly: options.hourly ?? [],
      daily: options.daily ?? [],
    },
  };
}

/** Kurallar için tek günün sinyali; varsayılan kovan açmaya uygun, uyarısız gün. */
export function daySignal(
  date: string,
  overrides: Partial<DayWeatherSignal> = {},
): DayWeatherSignal {
  return {
    date,
    temperatureMin: 10,
    temperatureMax: 22,
    windGustsMax: 25,
    inspectionSuitable: true,
    inspectionBlockers: [],
    inspectionSource: 'daily',
    inspectionTemperature: 22,
    inspectionWind: 12,
    frost: false,
    heat: false,
    strongWind: false,
    ...overrides,
  };
}

/** `from`'dan başlayan `count` günlük uygun hava; `overrides[i]` i. günü değiştirir. */
export function weatherSignals(
  from: string,
  overrides: Partial<DayWeatherSignal>[] = [],
  count = 8,
): WeatherSignals {
  return {
    fetchedAt: `${from}T06:00:00.000Z`,
    days: Array.from({ length: count }, (_, i) =>
      daySignal(addCalendarDays(from, i), overrides[i] ?? {}),
    ),
  };
}

export const RAINY_DAY: Partial<DayWeatherSignal> = {
  inspectionSuitable: false,
  inspectionBlockers: ['rain'],
};
export const COLD_DAY: Partial<DayWeatherSignal> = {
  inspectionSuitable: false,
  inspectionBlockers: ['cold'],
  temperatureMax: 11.6,
  inspectionTemperature: 11.6,
};
export const WINDY_DAY: Partial<DayWeatherSignal> = {
  inspectionSuitable: false,
  inspectionBlockers: ['wind'],
  inspectionWind: 31.4,
};
