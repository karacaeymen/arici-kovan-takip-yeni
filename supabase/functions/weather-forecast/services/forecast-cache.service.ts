import type { Clock } from '../../_shared/clock.ts';
import type { Logger } from '../../_shared/observability/logger.ts';
import { type WeatherForecast, weatherForecastSchema } from '../providers/weather-provider.ts';
import type { WeatherCacheRepository } from '../repositories/weather-cache.repository.ts';

/** Önbellek ızgarası: koordinatlar 0,1°'ye (~11 km) yuvarlanır; yakın arılıklar aynı kaydı paylaşır. */
export interface GridPoint {
  latitude: number;
  longitude: number;
  /** `enlem,boylam`, bir ondalık basamakla; ör. `39.9,32.9`. */
  key: string;
}

const roundToGrid = (degrees: number) => {
  const rounded = Math.round(degrees * 10) / 10;
  return rounded === 0 ? 0 : rounded; // -0 → 0: anahtar "-0.0" olmasın
};

/**
 * Arılık koordinatının önbellek noktası. Sağlayıcıya da bu nokta sorulur: kayıt, aynı hücredeki
 * bütün arılıklar için aynıdır ve arılığın tam konumu dışarı gönderilmez.
 */
export function toGridPoint(latitude: number, longitude: number): GridPoint {
  const lat = roundToGrid(latitude);
  const lon = roundToGrid(longitude);
  return { latitude: lat, longitude: lon, key: `${lat.toFixed(1)},${lon.toFixed(1)}` };
}

export interface CachedForecast {
  forecast: WeatherForecast;
  fetchedAt: Date;
  expiresAt: Date;
}

export interface ForecastCacheService {
  /**
   * Kayıt varsa döner; `fresh` süresi dolmamış demektir. Okunamayan ya da biçimi eskimiş kayıt
   * yok sayılır (`null`), böylece önbellek hatası tahmini engellemez.
   */
  read(provider: string, key: string): Promise<(CachedForecast & { fresh: boolean }) | null>;
  /** Yeni tahmini şimdiki zaman ve TTL ile yazar. Yazma hatası loglanır, tahmin yine döner. */
  store(provider: string, key: string, forecast: WeatherForecast): Promise<CachedForecast>;
}

export function createForecastCacheService(deps: {
  repository: WeatherCacheRepository;
  clock: Clock;
  /** Önbellek süresi (ms); `WEATHER_CACHE_TTL_MINUTES`'tan gelir. */
  ttlMs: number;
  logger: Logger;
}): ForecastCacheService {
  return {
    async read(provider, key) {
      let row;
      try {
        row = await deps.repository.find(provider, key);
      } catch (error) {
        deps.logger.warn('weather_cache_read_failed', { provider, error });
        return null;
      }
      if (!row) return null;
      const parsed = weatherForecastSchema.safeParse(row.payload);
      if (!parsed.success) {
        deps.logger.warn('weather_cache_payload_invalid', { provider });
        return null;
      }
      const expiresAt = new Date(row.expires_at);
      return {
        forecast: parsed.data,
        fetchedAt: new Date(row.fetched_at),
        expiresAt,
        fresh: deps.clock.now().getTime() < expiresAt.getTime(),
      };
    },
    async store(provider, key, forecast) {
      const fetchedAt = deps.clock.now();
      const expiresAt = new Date(fetchedAt.getTime() + deps.ttlMs);
      try {
        await deps.repository.save({
          provider,
          key,
          payload: forecast,
          fetched_at: fetchedAt.toISOString(),
          expires_at: expiresAt.toISOString(),
        });
      } catch (error) {
        deps.logger.warn('weather_cache_write_failed', { provider, error });
      }
      return { forecast, fetchedAt, expiresAt };
    },
  };
}
