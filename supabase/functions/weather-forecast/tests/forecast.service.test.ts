import { assertEquals } from '@std/assert';

import { createFixedClock } from '../../_shared/clock.ts';
import type {
  ForecastRequest,
  WeatherForecast,
  WeatherProvider,
} from '../providers/weather-provider.ts';
import type { ApiaryLocationRow } from '../repositories/apiary-location.repository.ts';
import type { WeatherCacheRow } from '../repositories/weather-cache.repository.ts';
import { createForecastCacheService } from '../services/forecast-cache.service.ts';
import { createForecastService, dropPast } from '../services/forecast.service.ts';
import { captureLogger, memoryCacheRepository, sampleForecast } from './fakes.ts';

const APIARY = '00000000-0000-4000-8000-0000000000a1';
const TTL = 60 * 60 * 1000;
const located: ApiaryLocationRow = { id: APIARY, latitude: 39.9334, longitude: 32.8597 };

/** Mock sağlayıcı: çağrıları sayar; `fail` true iken reddeder. */
function mockProvider(forecast: WeatherForecast = sampleForecast()) {
  const calls: ForecastRequest[] = [];
  const state = { fail: false };
  const provider: WeatherProvider = {
    name: 'mock',
    fetchForecast: (request) => {
      calls.push(request);
      return state.fail
        ? Promise.reject(new Error('sağlayıcı yanıt vermedi'))
        : Promise.resolve(forecast);
    },
  };
  return { provider, calls, state };
}

function setup(
  options: { apiaries?: Record<string, ApiaryLocationRow | null>; cached?: WeatherCacheRow[] } = {},
) {
  const clock = createFixedClock('2026-12-24T09:10:00Z');
  const { logger, lines } = captureLogger(clock);
  const memory = memoryCacheRepository(options.cached);
  const mock = mockProvider();
  const apiaries = options.apiaries ?? { [APIARY]: located };
  const lookups: string[] = [];
  const service = createForecastService({
    apiaries: {
      findLocation: (id) => {
        lookups.push(id);
        return Promise.resolve(apiaries[id] ?? null);
      },
    },
    cache: createForecastCacheService({ repository: memory.repository, clock, ttlMs: TTL, logger }),
    provider: mock.provider,
    clock,
    logger,
  });
  return { service, clock, lines, rows: memory.rows, lookups, ...mock };
}

const cachedRow = (fetchedAt: string, expiresAt: string, forecast = sampleForecast()) => ({
  provider: 'mock',
  key: '39.9,32.9',
  payload: forecast,
  fetched_at: fetchedAt,
  expires_at: expiresAt,
});

Deno.test('görünmeyen arılık → apiary_not_found, sağlayıcı çağrılmaz', async () => {
  const { service, calls, lookups } = setup({ apiaries: {} });
  assertEquals(await service.getForecast(APIARY), { kind: 'apiary_not_found' });
  assertEquals(lookups, [APIARY]);
  assertEquals(calls.length, 0);
});

Deno.test('konumu olmayan arılık → location_missing', async () => {
  const { service, calls } = setup({
    apiaries: { [APIARY]: { id: APIARY, latitude: null, longitude: null } },
  });
  assertEquals(await service.getForecast(APIARY), { kind: 'location_missing' });
  assertEquals(calls.length, 0);
});

Deno.test('önbellekte yoksa sağlayıcıya ızgara noktası sorulur ve sonuç saklanır', async () => {
  const { service, calls, rows } = setup();
  const outcome = await service.getForecast(APIARY);

  assertEquals(calls, [
    { latitude: 39.9, longitude: 32.9, timezone: 'Europe/Istanbul', hours: 48, days: 8 },
  ]);
  assertEquals(outcome, {
    kind: 'ok',
    result: {
      apiaryId: APIARY,
      provider: 'mock',
      fetchedAt: '2026-12-24T09:10:00.000Z',
      expiresAt: '2026-12-24T10:10:00.000Z',
      stale: false,
      forecast: sampleForecast(),
    },
  });
  assertEquals(rows.get('mock|39.9,32.9')?.expires_at, '2026-12-24T10:10:00.000Z');
});

Deno.test('TTL içinde önbellekten döner; süre dolunca yeniden çekilir', async () => {
  const { service, calls, clock } = setup();
  await service.getForecast(APIARY);

  clock.advance(TTL - 60_000);
  const hit = await service.getForecast(APIARY);
  assertEquals(calls.length, 1);
  assertEquals(hit.kind === 'ok' && hit.result.fetchedAt, '2026-12-24T09:10:00.000Z');

  clock.advance(60_000);
  const refreshed = await service.getForecast(APIARY);
  assertEquals(calls.length, 2);
  assertEquals(refreshed.kind === 'ok' && refreshed.result.fetchedAt, '2026-12-24T10:10:00.000Z');
});

Deno.test('aynı ızgara hücresindeki komşu arılık aynı önbellek kaydını kullanır', async () => {
  const NEIGHBOUR = '00000000-0000-4000-8000-0000000000a2';
  const { service, calls } = setup({
    apiaries: {
      [APIARY]: located,
      [NEIGHBOUR]: { id: NEIGHBOUR, latitude: 39.87, longitude: 32.86 },
    },
  });
  const first = await service.getForecast(APIARY);
  const second = await service.getForecast(NEIGHBOUR);
  assertEquals(calls.length, 1);
  assertEquals(second.kind === 'ok' && second.result.apiaryId, NEIGHBOUR);
  assertEquals(
    first.kind === 'ok' && second.kind === 'ok' && second.result.forecast,
    first.kind === 'ok' && first.result.forecast,
  );
});

Deno.test('sağlayıcı hata verirse bayat önbellek stale: true ile döner', async () => {
  const { service, state, lines } = setup({
    cached: [cachedRow('2026-12-24T06:00:00.000Z', '2026-12-24T07:00:00.000Z')],
  });
  state.fail = true;
  const outcome = await service.getForecast(APIARY);
  assertEquals(outcome.kind, 'ok');
  if (outcome.kind !== 'ok') return;
  assertEquals(outcome.result.stale, true);
  assertEquals(outcome.result.fetchedAt, '2026-12-24T06:00:00.000Z');
  assertEquals(outcome.result.expiresAt, '2026-12-24T07:00:00.000Z');
  assertEquals(lines[0]?.msg, 'weather_provider_failed');
  assertEquals(lines[0]?.hasStaleCache, true);
});

Deno.test('sağlayıcı hata verir ve önbellek yoksa unavailable', async () => {
  const { service, state, rows } = setup();
  state.fail = true;
  assertEquals(await service.getForecast(APIARY), { kind: 'unavailable' });
  assertEquals(rows.size, 0);
});

Deno.test(
  'bayat kayıt varken sağlayıcı yanıt verirse yenisi döner ve kayıt güncellenir',
  async () => {
    const { service, calls, rows } = setup({
      cached: [cachedRow('2026-12-24T06:00:00.000Z', '2026-12-24T07:00:00.000Z')],
    });
    const outcome = await service.getForecast(APIARY);
    assertEquals(calls.length, 1);
    assertEquals(outcome.kind === 'ok' && outcome.result.stale, false);
    assertEquals(rows.get('mock|39.9,32.9')?.fetched_at, '2026-12-24T09:10:00.000Z');
  },
);

Deno.test('dropPast: biten saatler ve yerel takvimde geçmiş günler çıkarılır', () => {
  const forecast = sampleForecast();
  // 10:30Z: 09:00Z saati bitti, 10:00Z sürüyor
  const trimmed = dropPast(forecast, new Date('2026-12-24T10:30:00Z'));
  assertEquals(
    trimmed.hourly.map((hour) => hour.time),
    ['2026-12-24T10:00:00.000Z', '2026-12-24T11:00:00.000Z'],
  );
  assertEquals(trimmed.daily.length, 2);
  // 21:30Z = 25 Aralık 00:30 (Türkiye): 24 Aralık geçmişte kalır
  const nextDay = dropPast(forecast, new Date('2026-12-24T21:30:00Z'));
  assertEquals(
    nextDay.daily.map((day) => day.date),
    ['2026-12-25'],
  );
  assertEquals(nextDay.hourly, []);
  assertEquals(nextDay.current, forecast.current);
});

Deno.test('bayat önbellekten dönen tahmin şimdiye göre kırpılır', async () => {
  const { service, state, clock } = setup({
    cached: [cachedRow('2026-12-24T06:00:00.000Z', '2026-12-24T07:00:00.000Z')],
  });
  state.fail = true;
  clock.set('2026-12-24T11:20:00Z');
  const outcome = await service.getForecast(APIARY);
  assertEquals(outcome.kind === 'ok' && outcome.result.forecast.hourly.map((hour) => hour.time), [
    '2026-12-24T11:00:00.000Z',
  ]);
});
