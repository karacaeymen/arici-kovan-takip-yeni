import { type ForecastResult, forecastResultSchema } from '../../domain/weather/weather-forecast';
import { getSupabaseClient } from '../supabase/client';

import { type FunctionsInvoker, SyncRequestError, toSyncError } from './sync.client';

// `weather-forecast` Edge Function'ının istemcisi (TODO.md T5.2). Sözleşme:
// `GET /weather-forecast/:apiaryId` → `ForecastResult` (`src/domain/weather/weather-forecast.ts`).
// Arılık görünmüyorsa (404) ya da konumu yoksa (422) sonuç olarak döner; diğer hatalar senkronla
// aynı sınıflandırmayla (`SyncRequestError.kind`) fırlatılır: bağlantı yoksa `network`, sağlayıcıya
// ulaşılamıyorsa (503) `server`.

export type WeatherForecastResponse =
  | { kind: 'ok'; result: ForecastResult }
  | { kind: 'apiary_not_found' }
  | { kind: 'location_missing' };

export interface WeatherForecastClient {
  getForecast(apiaryId: string): Promise<WeatherForecastResponse>;
}

const REQUEST_TIMEOUT_MS = 20_000;

export function createWeatherForecastClient(functions: FunctionsInvoker): WeatherForecastClient {
  return {
    async getForecast(apiaryId) {
      let response: { data: unknown; error: unknown };
      try {
        response = await functions.invoke(`weather-forecast/${encodeURIComponent(apiaryId)}`, {
          method: 'GET',
          timeout: REQUEST_TIMEOUT_MS,
        });
      } catch (error) {
        throw toSyncError(error);
      }
      if (response.error) {
        const error = toSyncError(response.error);
        if (error.status === 404) return { kind: 'apiary_not_found' };
        if (error.status === 422) return { kind: 'location_missing' };
        throw error;
      }
      const parsed = forecastResultSchema.safeParse(response.data);
      if (!parsed.success || parsed.data.apiaryId !== apiaryId) {
        throw new SyncRequestError(
          'invalid_response',
          'weather-forecast: yanıt sözleşmeye uymuyor',
        );
      }
      return { kind: 'ok', result: parsed.data };
    },
  };
}

let client: WeatherForecastClient | undefined;

/** Uygulamanın Supabase istemcisiyle çalışan hava tahmini istemcisi. */
export function getWeatherForecastClient(): WeatherForecastClient {
  client ??= createWeatherForecastClient(getSupabaseClient().functions);
  return client;
}
