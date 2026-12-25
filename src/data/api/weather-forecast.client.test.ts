import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js';

import { IDS } from '../../test-utils/domain-fixtures';
import { daily, forecastResult, hourly } from '../../test-utils/weather-fixtures';

import type { FunctionsInvoker } from './sync.client';
import { createWeatherForecastClient } from './weather-forecast.client';

// Telefondaki güvenli depo Node'da yok; Supabase istemcisi yüklenirken sahtesi kullanılır.
jest.mock('expo-secure-store', () => ({}));

const PATH = `weather-forecast/${IDS.apiary}`;
const RESULT = forecastResult({
  daily: [daily('2027-05-10')],
  hourly: [hourly('2027-05-10', 12)],
});

function setup(response: { data?: unknown; error?: unknown } | Error) {
  const invoke = jest.fn<
    ReturnType<FunctionsInvoker['invoke']>,
    Parameters<FunctionsInvoker['invoke']>
  >(async () => {
    if (response instanceof Error) throw response;
    return { data: response.data ?? null, error: response.error ?? null };
  });
  return { invoke, client: createWeatherForecastClient({ invoke }) };
}

const httpError = (status: number) => new FunctionsHttpError(new Response(null, { status }));

describe('hava tahmini istemcisi', () => {
  it('tahmini GET weather-forecast/:apiaryId ile ister ve doğrular', async () => {
    const { invoke, client } = setup({ data: RESULT });
    await expect(client.getForecast(IDS.apiary)).resolves.toEqual({ kind: 'ok', result: RESULT });
    expect(invoke).toHaveBeenCalledWith(PATH, { method: 'GET', timeout: 20_000 });
  });

  it('404 arılık bulunamadı, 422 konum yok olarak döner', async () => {
    await expect(setup({ error: httpError(404) }).client.getForecast(IDS.apiary)).resolves.toEqual({
      kind: 'apiary_not_found',
    });
    await expect(setup({ error: httpError(422) }).client.getForecast(IDS.apiary)).resolves.toEqual({
      kind: 'location_missing',
    });
  });

  it('503 sunucu, bağlantı hatası network olarak fırlatılır', async () => {
    await expect(
      setup({ error: httpError(503) }).client.getForecast(IDS.apiary),
    ).rejects.toMatchObject({ kind: 'server', status: 503 });
    await expect(
      setup({ error: httpError(401) }).client.getForecast(IDS.apiary),
    ).rejects.toMatchObject({ kind: 'unauthorized' });
    await expect(
      setup({ error: new FunctionsFetchError(new Error('offline')) }).client.getForecast(
        IDS.apiary,
      ),
    ).rejects.toMatchObject({ kind: 'network' });
    await expect(
      setup(new TypeError('Network request failed')).client.getForecast(IDS.apiary),
    ).rejects.toMatchObject({ kind: 'network' });
  });

  it('sözleşmeye uymayan ya da başka arılığa ait yanıt invalid_response verir', async () => {
    await expect(
      setup({ data: { forecast: null } }).client.getForecast(IDS.apiary),
    ).rejects.toMatchObject({ kind: 'invalid_response' });
    await expect(
      setup({ data: { ...RESULT, apiaryId: IDS.hive } }).client.getForecast(IDS.apiary),
    ).rejects.toMatchObject({ kind: 'invalid_response' });
  });
});
