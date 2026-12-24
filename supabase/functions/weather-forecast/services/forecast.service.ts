import { type Clock, systemClock } from '../../_shared/clock.ts';
import { createLogger, type Logger } from '../../_shared/observability/logger.ts';
import {
  loadWeatherSource,
  type WeatherForecast,
  type WeatherProvider,
} from '../providers/weather-provider.ts';
import {
  type ApiaryLocationRepository,
  createUserApiaryLocationRepository,
} from '../repositories/apiary-location.repository.ts';
import { createWeatherCacheRepository } from '../repositories/weather-cache.repository.ts';
import {
  type CachedForecast,
  createForecastCacheService,
  type ForecastCacheService,
  toGridPoint,
} from './forecast-cache.service.ts';

/** Tahminin kapsamı: Türkiye saati, şu andan 48 saat, bugün + 7 gün. */
export const FORECAST_TIMEZONE = 'Europe/Istanbul';
export const FORECAST_HOURS = 48;
export const FORECAST_DAYS = 8;

const HOUR_MS = 60 * 60 * 1000;

/** `GET /weather-forecast/:apiaryId` yanıtı. */
export interface ForecastResult {
  apiaryId: string;
  provider: string;
  /** Tahminin sağlayıcıdan alındığı an (ISO 8601). */
  fetchedAt: string;
  /** Önbellekteki kaydın tazeliğini yitirdiği an (ISO 8601). */
  expiresAt: string;
  /** Sağlayıcıya ulaşılamadığı için süresi dolmuş önbellek kaydı döndüyse `true`. */
  stale: boolean;
  forecast: WeatherForecast;
}

export type ForecastOutcome =
  | { kind: 'ok'; result: ForecastResult }
  | { kind: 'apiary_not_found' }
  | { kind: 'location_missing' }
  | { kind: 'unavailable' };

export interface ForecastService {
  getForecast(apiaryId: string): Promise<ForecastOutcome>;
}

/** Geçmişte kalan saatleri (bitmiş saat) ve günleri (yerel takvime göre) çıkarır. */
export function dropPast(forecast: WeatherForecast, now: Date): WeatherForecast {
  const nowMs = now.getTime();
  const today = new Date(nowMs + forecast.utcOffsetSeconds * 1000).toISOString().slice(0, 10);
  return {
    ...forecast,
    hourly: forecast.hourly.filter((hour) => Date.parse(hour.time) + HOUR_MS > nowMs),
    daily: forecast.daily.filter((day) => day.date >= today),
  };
}

export function createForecastService(deps: {
  apiaries: ApiaryLocationRepository;
  cache: ForecastCacheService;
  provider: WeatherProvider;
  clock: Clock;
  logger: Logger;
}): ForecastService {
  const { provider } = deps;
  return {
    async getForecast(apiaryId) {
      const apiary = await deps.apiaries.findLocation(apiaryId);
      if (!apiary) return { kind: 'apiary_not_found' };
      if (apiary.latitude === null || apiary.longitude === null) {
        return { kind: 'location_missing' };
      }

      const point = toGridPoint(apiary.latitude, apiary.longitude);
      const respond = (entry: CachedForecast, stale: boolean): ForecastOutcome => ({
        kind: 'ok',
        result: {
          apiaryId,
          provider: provider.name,
          fetchedAt: entry.fetchedAt.toISOString(),
          expiresAt: entry.expiresAt.toISOString(),
          stale,
          forecast: dropPast(entry.forecast, deps.clock.now()),
        },
      });

      const cached = await deps.cache.read(provider.name, point.key);
      if (cached?.fresh) return respond(cached, false);

      let forecast: WeatherForecast;
      try {
        forecast = await provider.fetchForecast({
          latitude: point.latitude,
          longitude: point.longitude,
          timezone: FORECAST_TIMEZONE,
          hours: FORECAST_HOURS,
          days: FORECAST_DAYS,
        });
      } catch (error) {
        deps.logger.warn('weather_provider_failed', {
          provider: provider.name,
          hasStaleCache: cached !== null,
          error,
        });
        return cached ? respond(cached, true) : { kind: 'unavailable' };
      }
      return respond(await deps.cache.store(provider.name, point.key, forecast), false);
    },
  };
}

/** Kullanıcının oturumuyla ve yapılandırmadaki sağlayıcıyla kurulan servis (route bunu kullanır). */
export function createDefaultForecastService(authorization: string): ForecastService {
  const { provider, cacheTtlMs } = loadWeatherSource();
  const logger = createLogger({
    function: 'weather-forecast',
    route: 'GET /weather-forecast/:apiaryId',
  });
  return createForecastService({
    apiaries: createUserApiaryLocationRepository(authorization),
    cache: createForecastCacheService({
      repository: createWeatherCacheRepository(),
      clock: systemClock,
      ttlMs: cacheTtlMs,
      logger,
    }),
    provider,
    clock: systemClock,
    logger,
  });
}
