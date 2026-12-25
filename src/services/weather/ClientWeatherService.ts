import type { WeatherForecastClient } from '../../data/api/weather-forecast.client';
import { SyncRequestError } from '../../data/api/sync.client';
import type { Clock } from '../../lib/clock';
import { reportError } from '../../lib/observability/report';
import { withServiceErrors } from '../../lib/observability/withServiceErrors';

import type { CachedForecast, WeatherForecastCache } from './weatherForecastCache';

// İstemci hava servisi (TODO.md T5.2): arılığın tahminini `weather-forecast` Edge Function'ından
// çeker ve son tahmini telefonda saklar. Ekran (`useWeather`) ve takvim kuralları
// (`WeatherSignalService`) her zaman önbellekten okur; çevrimdışıyken son tahmin, alındığı an
// (`result.fetchedAt`, "güncellenme zamanı") ile birlikte döner.
//
// `refresh` sunucunun önbelleği tazeyken (`result.expiresAt` geçmediyse) yeniden istek atmaz;
// `force` bunu atlar. Arılık bulunamazsa ya da konumu silindiyse eski tahmin silinir: başka bir
// konumun havası gösterilmez. Bağlantı hatası bildirilmez (çevrimdışı olağandır); sunucu ve
// sözleşme hataları bildirilir ama önbellek varsa yine o döner.

export type WeatherRefreshOutcome =
  /** Tahmin güncel: yeni alındı (`fromCache: false`) ya da önbellekteki hâlâ taze. */
  | { kind: 'ok'; forecast: CachedForecast; fromCache: boolean }
  /** Sunucuya ulaşılamadı; son tahmin döner. */
  | { kind: 'offline'; forecast: CachedForecast }
  /** Sunucuya ulaşılamadı ve önbellekte tahmin yok. */
  | { kind: 'unavailable' }
  | { kind: 'location_missing' }
  | { kind: 'apiary_not_found' };

export interface ClientWeatherServiceDeps {
  client: WeatherForecastClient;
  cache: WeatherForecastCache;
  clock: Clock;
}

export function createClientWeatherService({ client, cache, clock }: ClientWeatherServiceDeps) {
  const running = new Map<string, Promise<WeatherRefreshOutcome>>();

  const isFresh = (entry: CachedForecast) =>
    clock.now().getTime() < new Date(entry.result.expiresAt).getTime();

  const fetchOnce = async (apiaryId: string): Promise<WeatherRefreshOutcome> => {
    try {
      const response = await client.getForecast(apiaryId);
      if (response.kind !== 'ok') {
        if (cache.get(apiaryId)) cache.remove(apiaryId);
        return response;
      }
      const forecast = cache.save(apiaryId, response.result, clock.now().toISOString());
      return { kind: 'ok', forecast, fromCache: false };
    } catch (error) {
      if (!(error instanceof SyncRequestError && error.kind === 'network')) {
        reportError(error, { layer: 'service', feature: 'weather', operation: 'refresh' });
      }
      const cached = cache.get(apiaryId);
      return cached ? { kind: 'offline', forecast: cached } : { kind: 'unavailable' };
    }
  };

  /**
   * Tahmini gerekiyorsa sunucudan yeniler. Aynı arılık için aynı anda tek istek çalışır; ikinci
   * çağrı sürenin sonucunu bekler. Hata fırlatmaz: sonuç `kind` ile döner.
   */
  function refresh(
    apiaryId: string,
    options: { force?: boolean } = {},
  ): Promise<WeatherRefreshOutcome> {
    const cached = cache.get(apiaryId);
    if (!options.force && cached && isFresh(cached)) {
      return Promise.resolve({ kind: 'ok', forecast: cached, fromCache: true });
    }
    let pending = running.get(apiaryId);
    if (!pending) {
      pending = fetchOnce(apiaryId).finally(() => running.delete(apiaryId));
      running.set(apiaryId, pending);
    }
    return pending;
  }

  return withServiceErrors(
    {
      refresh,

      /** Birden çok arılığı sırayla yeniler (arka plan işi için); her biri `refresh` kuralıyla. */
      async refreshAll(
        apiaryIds: readonly string[],
      ): Promise<Record<string, WeatherRefreshOutcome>> {
        const outcomes: Record<string, WeatherRefreshOutcome> = {};
        for (const id of apiaryIds) outcomes[id] = await refresh(id);
        return outcomes;
      },

      /** Arılığın telefondaki son tahmini; yoksa `null`. */
      getCached(apiaryId: string): CachedForecast | null {
        return cache.get(apiaryId);
      },

      /** Önbellek değişince çağrılır (`useSyncExternalStore`). */
      subscribe(listener: () => void): () => void {
        return cache.subscribe(listener);
      },

      /** Gösterim için "şu an" (geçmiş saatler ve "bugün" buna göre ayrılır). */
      now: () => clock.now(),

      /** Bütün tahminleri siler (oturum kapanınca). */
      clear(): void {
        cache.clear();
      },
    },
    { feature: 'weather' },
  );
}

export type ClientWeatherService = ReturnType<typeof createClientWeatherService>;
