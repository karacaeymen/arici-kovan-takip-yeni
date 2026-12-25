import { computeWeatherSignals, type WeatherSignals } from '../../domain/weather/weather-signals';
import type { Clock } from '../../lib/clock';
import { withServiceErrors } from '../../lib/observability/withServiceErrors';

import type { ClientWeatherService } from './ClientWeatherService';

// Hava sinyali servisi (TODO.md T5.3): arılığın telefondaki son tahminini takvim kurallarının
// okuduğu sinyallere çevirir (`computeWeatherSignals`). Ağa çıkmaz; tahmini yenilemek
// `ClientWeatherService.refresh`'in işidir. Tahmin yoksa ya da çok eskiyse `null` döner ve hava
// kuralları öneri üretmez.

export interface WeatherSignalServiceDeps {
  weather: Pick<ClientWeatherService, 'getCached'>;
  clock: Clock;
}

export function createWeatherSignalService({ weather, clock }: WeatherSignalServiceDeps) {
  return withServiceErrors(
    {
      /** Arılığın bugünden başlayan hava sinyalleri; tahmin yoksa ya da eskiyse `null`. */
      signalsFor(apiaryId: string): WeatherSignals | null {
        return computeWeatherSignals(weather.getCached(apiaryId)?.result ?? null, clock.now());
      },
    },
    { feature: 'weather' },
  );
}

export type WeatherSignalService = ReturnType<typeof createWeatherSignalService>;
