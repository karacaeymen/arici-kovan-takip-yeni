import { SyncRequestError } from '../../data/api/sync.client';
import type {
  WeatherForecastClient,
  WeatherForecastResponse,
} from '../../data/api/weather-forecast.client';
import { createFixedClock } from '../../lib/clock';
import { reportError } from '../../lib/observability/report';
import { IDS } from '../../test-utils/domain-fixtures';
import { daily, forecastResult } from '../../test-utils/weather-fixtures';

import { createClientWeatherService } from './ClientWeatherService';
import { createMemoryForecastStorage, createWeatherForecastCache } from './weatherForecastCache';

// Telefondaki güvenli depo Node'da yok; Supabase istemcisi yüklenirken sahtesi kullanılır.
jest.mock('expo-secure-store', () => ({}));
jest.mock('../../lib/observability/report', () => ({ reportError: jest.fn() }));

const NOW = '2027-05-10T09:30:00.000Z';
const RESULT = forecastResult({
  daily: [daily('2027-05-10')],
  fetchedAt: '2027-05-10T09:00:00.000Z',
  expiresAt: '2027-05-10T10:00:00.000Z',
});
const NEWER = forecastResult({
  daily: [daily('2027-05-10', { temperatureMax: 25 })],
  fetchedAt: '2027-05-10T10:05:00.000Z',
  expiresAt: '2027-05-10T11:05:00.000Z',
});

function setup(responses: (WeatherForecastResponse | Error)[] = []) {
  const queue = [...responses];
  const getForecast = jest.fn<Promise<WeatherForecastResponse>, [string]>(async () => {
    const next = queue.shift();
    if (!next) throw new Error('beklenmeyen istek');
    if (next instanceof Error) throw next;
    return next;
  });
  const client: WeatherForecastClient = { getForecast };
  const storage = createMemoryForecastStorage();
  const cache = createWeatherForecastCache(storage);
  const clock = createFixedClock(NOW);
  const service = createClientWeatherService({ client, cache, clock });
  return { service, getForecast, storage, clock, cache };
}

const ok = (result = RESULT): WeatherForecastResponse => ({ kind: 'ok', result });
const network = () => new SyncRequestError('network', 'Sunucuya ulaşılamadı');

beforeEach(() => jest.mocked(reportError).mockClear());

describe('ClientWeatherService', () => {
  it('tahmini çeker, telefona kaydeder ve önbellekten okutur', async () => {
    const { service, getForecast } = setup([ok()]);
    expect(service.getCached(IDS.apiary)).toBeNull();
    await expect(service.refresh(IDS.apiary)).resolves.toEqual({
      kind: 'ok',
      fromCache: false,
      forecast: { result: RESULT, savedAt: NOW },
    });
    expect(getForecast).toHaveBeenCalledWith(IDS.apiary);
    expect(service.getCached(IDS.apiary)).toEqual({ result: RESULT, savedAt: NOW });
  });

  it('sunucunun önbelleği tazeyken yeniden istek atmaz; süre dolunca ya da force ile atar', async () => {
    const { service, getForecast, clock } = setup([ok(), ok(NEWER), ok(NEWER)]);
    await service.refresh(IDS.apiary);
    await expect(service.refresh(IDS.apiary)).resolves.toMatchObject({
      kind: 'ok',
      fromCache: true,
    });
    expect(getForecast).toHaveBeenCalledTimes(1);

    await expect(service.refresh(IDS.apiary, { force: true })).resolves.toMatchObject({
      fromCache: false,
    });
    clock.set('2027-05-10T11:05:00.000Z');
    await service.refresh(IDS.apiary);
    expect(getForecast).toHaveBeenCalledTimes(3);
  });

  it('aynı anda tek istek çalışır', async () => {
    const { service, getForecast } = setup([ok()]);
    const [a, b] = await Promise.all([service.refresh(IDS.apiary), service.refresh(IDS.apiary)]);
    expect(a).toBe(b);
    expect(getForecast).toHaveBeenCalledTimes(1);
  });

  it('çevrimdışıyken son tahmini döndürür; bağlantı hatasını bildirmez', async () => {
    const { service, clock } = setup([ok(), network()]);
    await service.refresh(IDS.apiary);
    clock.set('2027-05-11T08:00:00.000Z');
    await expect(service.refresh(IDS.apiary)).resolves.toEqual({
      kind: 'offline',
      forecast: { result: RESULT, savedAt: NOW },
    });
    expect(reportError).not.toHaveBeenCalled();
  });

  it('önbellek yoksa ve sunucuya ulaşılamazsa unavailable; sunucu hatası bildirilir', async () => {
    const { service } = setup([
      network(),
      new SyncRequestError('server', 'Sunucu hatası (503)', 503),
    ]);
    await expect(service.refresh(IDS.apiary)).resolves.toEqual({ kind: 'unavailable' });
    await expect(service.refresh(IDS.apiary)).resolves.toEqual({ kind: 'unavailable' });
    expect(reportError).toHaveBeenCalledTimes(1);
    expect(reportError).toHaveBeenCalledWith(expect.any(SyncRequestError), {
      layer: 'service',
      feature: 'weather',
      operation: 'refresh',
    });
  });

  it('konum silindiyse ya da arılık yoksa eski tahmini siler', async () => {
    const { service, clock } = setup([
      ok(),
      { kind: 'location_missing' },
      { kind: 'apiary_not_found' },
    ]);
    await service.refresh(IDS.apiary);
    clock.set('2027-05-10T12:00:00.000Z');
    await expect(service.refresh(IDS.apiary)).resolves.toEqual({ kind: 'location_missing' });
    expect(service.getCached(IDS.apiary)).toBeNull();
    await expect(service.refresh(IDS.apiary)).resolves.toEqual({ kind: 'apiary_not_found' });
  });

  it('refreshAll arılıkları sırayla yeniler', async () => {
    const other = forecastResult({ apiaryId: IDS.hive, daily: [daily('2027-05-10')] });
    const { service, getForecast } = setup([ok(), ok(other)]);
    await expect(service.refreshAll([IDS.apiary, IDS.hive])).resolves.toEqual({
      [IDS.apiary]: expect.objectContaining({ kind: 'ok' }),
      [IDS.hive]: expect.objectContaining({ kind: 'ok' }),
    });
    expect(getForecast.mock.calls).toEqual([[IDS.apiary], [IDS.hive]]);
  });

  it('abonelere değişikliği bildirir; clear hepsini siler', async () => {
    const { service, storage } = setup([ok()]);
    const listener = jest.fn();
    const unsubscribe = service.subscribe(listener);
    await service.refresh(IDS.apiary);
    expect(listener).toHaveBeenCalledTimes(1);
    service.clear();
    expect(listener).toHaveBeenCalledTimes(2);
    expect(service.getCached(IDS.apiary)).toBeNull();
    expect(storage.keys()).toEqual([]);
    unsubscribe();
    service.clear();
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
