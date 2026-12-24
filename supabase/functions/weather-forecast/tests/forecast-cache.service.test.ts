import { assertEquals } from '@std/assert';

import { createFixedClock } from '../../_shared/clock.ts';
import type { WeatherCacheRepository } from '../repositories/weather-cache.repository.ts';
import { createForecastCacheService, toGridPoint } from '../services/forecast-cache.service.ts';
import { captureLogger, memoryCacheRepository, sampleForecast } from './fakes.ts';

const TTL = 60 * 60 * 1000;

function setup(repository?: WeatherCacheRepository) {
  const clock = createFixedClock('2026-12-24T09:10:00Z');
  const memory = memoryCacheRepository();
  const { logger, lines } = captureLogger(clock);
  const cache = createForecastCacheService({
    repository: repository ?? memory.repository,
    clock,
    ttlMs: TTL,
    logger,
  });
  return { clock, cache, rows: memory.rows, lines };
}

Deno.test('ızgara: koordinatlar 0,1°ye yuvarlanır, yakın arılıklar aynı anahtarı paylaşır', () => {
  assertEquals(toGridPoint(39.9334, 32.8597), {
    latitude: 39.9,
    longitude: 32.9,
    key: '39.9,32.9',
  });
  assertEquals(toGridPoint(39.87, 32.86).key, '39.9,32.9');
  assertEquals(toGridPoint(39.84, 32.86).key, '39.8,32.9');
  assertEquals(toGridPoint(41, 29).key, '41.0,29.0');
  assertEquals(toGridPoint(-0.04, -0.01).key, '0.0,0.0');
  assertEquals(toGridPoint(-33.86, -151.21).key, '-33.9,-151.2');
});

Deno.test('kayıt yoksa null', async () => {
  const { cache } = setup();
  assertEquals(await cache.read('open-meteo', '39.9,32.9'), null);
});

Deno.test('yazılan kayıt TTL süresince taze, sonra bayat okunur', async () => {
  const { cache, clock, rows } = setup();
  const stored = await cache.store('open-meteo', '39.9,32.9', sampleForecast());
  assertEquals(stored.fetchedAt.toISOString(), '2026-12-24T09:10:00.000Z');
  assertEquals(stored.expiresAt.toISOString(), '2026-12-24T10:10:00.000Z');
  assertEquals(rows.get('open-meteo|39.9,32.9'), {
    provider: 'open-meteo',
    key: '39.9,32.9',
    payload: sampleForecast(),
    fetched_at: '2026-12-24T09:10:00.000Z',
    expires_at: '2026-12-24T10:10:00.000Z',
  });

  clock.advance(TTL - 1);
  const fresh = await cache.read('open-meteo', '39.9,32.9');
  assertEquals(fresh?.fresh, true);
  assertEquals(fresh?.forecast, sampleForecast());
  assertEquals(fresh?.fetchedAt.toISOString(), '2026-12-24T09:10:00.000Z');

  clock.advance(1);
  assertEquals((await cache.read('open-meteo', '39.9,32.9'))?.fresh, false);
});

Deno.test('kayıtlar sağlayıcıya göre ayrılır', async () => {
  const { cache } = setup();
  await cache.store('open-meteo', '39.9,32.9', sampleForecast());
  assertEquals(await cache.read('met-norway', '39.9,32.9'), null);
});

Deno.test('biçimi bozuk ya da eski kayıt yok sayılır ve loglanır', async () => {
  const { repository } = memoryCacheRepository([
    {
      provider: 'open-meteo',
      key: '39.9,32.9',
      payload: { hourly: 'eski biçim' },
      fetched_at: '2026-12-24T09:00:00+00:00',
      expires_at: '2026-12-24T10:00:00+00:00',
    },
  ]);
  const { cache, lines } = setup(repository);
  assertEquals(await cache.read('open-meteo', '39.9,32.9'), null);
  assertEquals(lines[0]?.msg, 'weather_cache_payload_invalid');
});

Deno.test('veritabanı hatası tahmini engellemez: okuma null, yazma yine kaydı döner', async () => {
  const failing: WeatherCacheRepository = {
    find: () => Promise.reject(new Error('bağlantı yok')),
    save: () => Promise.reject(new Error('bağlantı yok')),
  };
  const { cache, lines } = setup(failing);
  assertEquals(await cache.read('open-meteo', '39.9,32.9'), null);
  const stored = await cache.store('open-meteo', '39.9,32.9', sampleForecast());
  assertEquals(stored.forecast, sampleForecast());
  assertEquals(
    lines.map((line) => [line.level, line.msg]),
    [
      ['warn', 'weather_cache_read_failed'],
      ['warn', 'weather_cache_write_failed'],
    ],
  );
});
