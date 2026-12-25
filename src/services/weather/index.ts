import Storage from 'expo-sqlite/kv-store';

import { getWeatherForecastClient } from '../../data/api/weather-forecast.client';
import { systemClock } from '../../lib/clock';

import { type ClientWeatherService, createClientWeatherService } from './ClientWeatherService';
import { createWeatherForecastCache } from './weatherForecastCache';
import { createWeatherSignalService, type WeatherSignalService } from './WeatherSignalService';

// Hava servislerinin gerçek bağımlılıklarla kurulduğu yer (TODO.md T5.2–T5.3). Son tahminler
// telefonda `expo-sqlite/kv-store`'da saklanır. Tahminin ne zaman yenileneceğine çağıran karar
// verir (hava kartı açılınca, arka plan işi; T5.7).

let weatherService: ClientWeatherService | undefined;

export function getClientWeatherService(): ClientWeatherService {
  weatherService ??= createClientWeatherService({
    client: getWeatherForecastClient(),
    cache: createWeatherForecastCache(Storage),
    clock: systemClock,
  });
  return weatherService;
}

let signalService: WeatherSignalService | undefined;

export function getWeatherSignalService(): WeatherSignalService {
  signalService ??= createWeatherSignalService({
    weather: getClientWeatherService(),
    clock: systemClock,
  });
  return signalService;
}

export type { ClientWeatherService, WeatherRefreshOutcome } from './ClientWeatherService';
export type { CachedForecast } from './weatherForecastCache';
export type { WeatherSignalService } from './WeatherSignalService';
