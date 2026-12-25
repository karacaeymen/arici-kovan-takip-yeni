import { createServiceClient, type DbClient } from '../../_shared/db/client.ts';

export interface CachedForecastRow {
  /** Izgara anahtarı (`enlem,boylam`, bir ondalık). */
  key: string;
  payload: unknown;
  fetchedAt: Date;
}

export interface WeatherCacheRepository {
  /** Anahtarların en yeni kaydı (sağlayıcı fark etmeksizin); kaydı olmayan anahtar dönmez. */
  findLatest(keys: readonly string[]): Promise<Map<string, CachedForecastRow>>;
}

export const IN_CHUNK = 200;

/**
 * SQL çağrıları yalnızca buradadır. `weather_cache` kullanıcılara kapalıdır; yalnızca service_role
 * okur (T5.1). Bu fonksiyon önbelleğe yazmaz ve sağlayıcıyı çağırmaz: tahmini istemcinin arka plan
 * işi ve hava ekranı `weather-forecast` üzerinden tazeler.
 */
export function createWeatherCacheRepository(
  client: DbClient = createServiceClient(),
): WeatherCacheRepository {
  return {
    async findLatest(keys) {
      const out = new Map<string, CachedForecastRow>();
      const unique = [...new Set(keys)];
      for (let i = 0; i < unique.length; i += IN_CHUNK) {
        const { data, error } = await client
          .from('weather_cache')
          .select('key, payload, fetched_at')
          .in('key', unique.slice(i, i + IN_CHUNK));
        if (error) throw new Error(`weather_cache okunamadı: ${error.message}`);
        for (const row of (data ?? []) as { key: string; payload: unknown; fetched_at: string }[]) {
          const fetchedAt = new Date(row.fetched_at);
          const current = out.get(row.key);
          if (!current || current.fetchedAt < fetchedAt) {
            out.set(row.key, { key: row.key, payload: row.payload, fetchedAt });
          }
        }
      }
      return out;
    },
  };
}
