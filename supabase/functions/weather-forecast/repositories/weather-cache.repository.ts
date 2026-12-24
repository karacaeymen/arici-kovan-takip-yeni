import { createServiceClient, type DbClient } from '../../_shared/db/client.ts';

/** `weather_cache` satırı. `payload`, sağlayıcıdan bağımsız tahmindir (servis doğrular). */
export interface WeatherCacheRow {
  provider: string;
  key: string;
  payload: unknown;
  fetched_at: string;
  expires_at: string;
}

export interface WeatherCacheRepository {
  /** Sağlayıcı ve ızgara anahtarına ait kayıt; yoksa `null`. */
  find(provider: string, key: string): Promise<WeatherCacheRow | null>;
  /** Kaydı yazar; aynı sağlayıcı + anahtar varsa üzerine yazar. */
  save(row: WeatherCacheRow): Promise<void>;
}

/**
 * SQL çağrıları yalnızca buradadır. `weather_cache` kullanıcılara kapalıdır (RLS, politika yok);
 * bu yüzden istemci service_role ile çalışır. Kullanıcının arılığa erişimi önceden, kendi
 * JWT'siyle (`apiary-location.repository.ts`) doğrulanır.
 */
export function createWeatherCacheRepository(
  client: DbClient = createServiceClient(),
): WeatherCacheRepository {
  return {
    async find(provider, key) {
      const { data, error } = await client
        .from('weather_cache')
        .select('provider, key, payload, fetched_at, expires_at')
        .eq('provider', provider)
        .eq('key', key)
        .maybeSingle();
      if (error) throw new Error(`weather_cache okunamadı: ${error.message}`);
      return (data as WeatherCacheRow | null) ?? null;
    },
    async save(row) {
      const { error } = await client.from('weather_cache').upsert(row, {
        onConflict: 'provider,key',
      });
      if (error) throw new Error(`weather_cache yazılamadı: ${error.message}`);
    },
  };
}
