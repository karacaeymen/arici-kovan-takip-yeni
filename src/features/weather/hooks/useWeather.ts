import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { toForecastView } from '../../../domain/weather/forecast-view';
import { getClientWeatherService, type WeatherRefreshOutcome } from '../../../services/weather';

/**
 * Arılığın hava tahmini (TODO.md T5.2): `ClientWeatherService` önbelleği → bu hook → ekran. Ekran
 * açılınca, ekrana ya da uygulamaya dönülünce yenilenir (önbellek tazeyse istek atılmaz). `refresh`
 * elle yenilemedir. `view` yoksa nedeni `status`'tadır.
 */
export function useWeather(apiaryId: string) {
  const service = getClientWeatherService();
  const cached = useSyncExternalStore(service.subscribe, () => service.getCached(apiaryId));
  const [now, setNow] = useState(() => service.now());
  const [outcome, setOutcome] = useState<WeatherRefreshOutcome['kind'] | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(
    async (force: boolean) => {
      setNow(service.now());
      const { kind } = await service.refresh(apiaryId, { force });
      setNow(service.now());
      setOutcome(kind);
    },
    [service, apiaryId],
  );

  useFocusEffect(
    useCallback(() => {
      void load(false);
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') void load(false);
      });
      return () => subscription.remove();
    }, [load]),
  );

  const refresh = async () => {
    setRefreshing(true);
    await load(true);
    setRefreshing(false);
  };

  const view = useMemo(() => cached && toForecastView(cached.result, now), [cached, now]);
  // Tahmin artık bugünü kapsamıyorsa `view` yoktur; sonuç `ok`/`offline` olsa da veri yok sayılır.
  const status: 'loading' | Exclude<WeatherRefreshOutcome['kind'], 'ok' | 'offline'> =
    outcome === 'ok' || outcome === 'offline' ? 'unavailable' : (outcome ?? 'loading');

  return {
    view,
    status,
    /** Yeni tahmin alınamadı: telefonda ya da sunucuda saklanan son tahmin görünüyor. */
    stale: outcome === 'offline' || cached?.result.stale === true,
    refreshing,
    refresh,
  };
}

export type WeatherView = ReturnType<typeof useWeather>;
