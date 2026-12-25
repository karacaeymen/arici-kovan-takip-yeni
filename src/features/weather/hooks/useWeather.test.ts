import { act, renderHook, waitFor } from '@testing-library/react-native';
import { AppState } from 'react-native';

import { SyncRequestError } from '@/data/api/sync.client';
import type { WeatherForecastResponse } from '@/data/api/weather-forecast.client';
import { createFixedClock } from '@/lib/clock';
import {
  type ClientWeatherService,
  createClientWeatherService,
} from '@/services/weather/ClientWeatherService';
import {
  createMemoryForecastStorage,
  createWeatherForecastCache,
} from '@/services/weather/weatherForecastCache';
import { IDS } from '@/test-utils/domain-fixtures';
import { daily, forecastResult } from '@/test-utils/weather-fixtures';

import { useWeather } from './useWeather';

jest.mock('expo-secure-store', () => ({}));
// Ekrana dönüş, testte `mockFocus` çağrılarak taklit edilir.
let mockFocus: () => void;
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    useFocusEffect: (effect: () => void) => {
      mockFocus = effect;
      useEffect(effect, [effect]);
    },
  };
});

let mockService: ClientWeatherService;
jest.mock('@/services/weather', () => ({ getClientWeatherService: () => mockService }));

const NOW = '2027-05-10T09:30:00.000Z';
const RESULT = forecastResult({
  daily: [daily('2027-05-10')],
  fetchedAt: '2027-05-10T09:00:00.000Z',
  expiresAt: '2027-05-10T10:00:00.000Z',
});
const offline = () => new SyncRequestError('network', 'Sunucuya ulaşılamadı');

function setup(...responses: (WeatherForecastResponse | Error)[]) {
  const getForecast = jest.fn(async () => {
    const next = responses.shift();
    if (!next || next instanceof Error) throw next ?? offline();
    return next;
  });
  const clock = createFixedClock(NOW);
  const cache = createWeatherForecastCache(createMemoryForecastStorage());
  mockService = createClientWeatherService({ client: { getForecast }, cache, clock });
  return { getForecast, clock, cache };
}

describe('useWeather', () => {
  it('açılınca tahmini çeker; tazeyken geri dönünce yeniden istek atmaz', async () => {
    const { getForecast } = setup({ kind: 'ok', result: RESULT });
    const { result } = await renderHook(() => useWeather(IDS.apiary));
    await waitFor(() => expect(result.current.view?.today?.date).toBe('2027-05-10'));
    expect(result.current.stale).toBe(false);

    await act(async () => mockFocus());
    expect(getForecast).toHaveBeenCalledTimes(1);
  });

  it('çevrimdışıyken son tahmini güncellenme zamanıyla verir', async () => {
    const { cache, clock } = setup(offline());
    cache.save(IDS.apiary, RESULT, NOW);
    clock.advance(3 * 3_600_000);
    const { result } = await renderHook(() => useWeather(IDS.apiary));

    await waitFor(() => expect(result.current.stale).toBe(true));
    expect(result.current.view?.updatedAt).toEqual({ date: '2027-05-10', clock: '12:00' });
  });

  it('saklanan tahmin artık bugünü kapsamıyorsa veri yok sayılır', async () => {
    const { cache, clock } = setup(offline());
    cache.save(IDS.apiary, RESULT, NOW);
    clock.advance(5 * 24 * 3_600_000);
    const { result } = await renderHook(() => useWeather(IDS.apiary));

    await waitFor(() => expect(result.current.status).toBe('unavailable'));
    expect(result.current.view).toBeNull();
  });

  it('konum yoksa bunu söyler; uygulamaya dönülünce yeniden dener', async () => {
    const listen = jest.spyOn(AppState, 'addEventListener');
    setup({ kind: 'location_missing' }, { kind: 'ok', result: RESULT });
    const { result } = await renderHook(() => useWeather(IDS.apiary));
    await waitFor(() => expect(result.current.status).toBe('location_missing'));

    await act(async () => listen.mock.calls.at(-1)?.[1]('active'));
    await waitFor(() => expect(result.current.view).not.toBeNull());
  });

  it('elle yenileme tazelik süresini beklemez', async () => {
    const newer = forecastResult({
      daily: [daily('2027-05-10', { temperatureMax: 30 })],
      fetchedAt: '2027-05-10T09:29:00.000Z',
    });
    const { getForecast } = setup({ kind: 'ok', result: RESULT }, { kind: 'ok', result: newer });
    const { result } = await renderHook(() => useWeather(IDS.apiary));
    await waitFor(() => expect(result.current.view).not.toBeNull());

    await act(async () => result.current.refresh());
    expect(getForecast).toHaveBeenCalledTimes(2);
    expect(result.current.view?.today?.temperatureMax).toBe(30);
    expect(result.current.refreshing).toBe(false);
  });
});
