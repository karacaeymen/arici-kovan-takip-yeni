import { assertEquals } from '@std/assert';

import { createFixedClock } from '../../_shared/clock.ts';
import type { AlertSubscription } from '../repositories/alert-subscription.repository.ts';
import type { CachedForecastRow } from '../repositories/weather-cache.repository.ts';
import { createAlertRunService, gridKey } from '../services/alert-run.service.ts';
import { createPushSenderService } from '../services/push-sender.service.ts';
import { fakeProvider, fakeTokens, memoryLogger, NOW, payload } from './fakes.ts';

const FETCHED = new Date('2027-04-10T12:00:00Z');

function setup(apiaries: AlertSubscription[], cache: Record<string, unknown>) {
  const tokens = fakeTokens([
    { token: 'ExpoPushToken[u1a]', userId: 'u1' },
    { token: 'ExpoPushToken[u1b]', userId: 'u1' },
    { token: 'ExpoPushToken[u2]', userId: 'u2' },
  ]);
  const push = fakeProvider();
  const { logger, lines } = memoryLogger();
  const requestedKeys: string[][] = [];
  const service = createAlertRunService({
    subscriptions: { listAll: () => Promise.resolve(apiaries) },
    cache: {
      findLatest: (keys) => {
        requestedKeys.push([...keys]);
        const out = new Map<string, CachedForecastRow>();
        for (const [key, p] of Object.entries(cache)) {
          out.set(key, { key, payload: p, fetchedAt: FETCHED });
        }
        return Promise.resolve(out);
      },
    },
    tokens: tokens.repo,
    sender: createPushSenderService({
      provider: push.provider,
      tokens: tokens.repo,
      logger,
      pruneDeadTokens: true,
    }),
    clock: createFixedClock(NOW),
    logger,
  });
  return { service, push, tokens, lines, requestedKeys };
}

const apiary = (id: string, userId: string, lat: number, lon: number): AlertSubscription => ({
  apiaryId: id,
  apiaryName: id,
  latitude: lat,
  longitude: lon,
  userId,
});

Deno.test('gridKey weather-forecast önbellek anahtarıyla aynı', () => {
  assertEquals(gridKey(39.93, 32.86), '39.9,32.9');
  assertEquals(gridKey(-0.04, 0.04), '0.0,0.0');
  assertEquals(gridKey(41, 29.05), '41.0,29.1');
});

Deno.test('kullanıcı başına tek metin, her belirtecine bir bildirim', async () => {
  const { service, push, tokens, requestedKeys } = setup(
    [
      apiary('Yayla', 'u1', 39.91, 32.91),
      apiary('Dere', 'u1', 40.0, 33.0),
      apiary('Ova', 'u2', 38.0, 27.0),
      apiary('Konumsuz-önbelleksiz', 'u2', 37.0, 30.0),
    ],
    {
      '39.9,32.9': payload({ min: -2 }),
      '40.0,33.0': payload({ gust: 70 }),
      '38.0,27.0': payload(),
    },
  );
  const summary = await service.run();
  assertEquals(requestedKeys, [['39.9,32.9', '40.0,33.0', '38.0,27.0', '37.0,30.0']]);
  assertEquals(tokens.requested, [['u1']]);
  const sent = push.batches.flat();
  assertEquals(
    sent.map((m) => m.to),
    ['ExpoPushToken[u1a]', 'ExpoPushToken[u1b]'],
  );
  assertEquals(sent[0]?.body, 'Don: Yayla (-2 °C). Kuvvetli rüzgâr: Dere (70 km/sa).');
  assertEquals(sent[0]?.data, { kind: 'weather-alert', date: '2027-04-11' });
  assertEquals(summary, {
    apiaries: 4,
    noForecast: 1,
    skipped: { stale: 0, invalid: 0, no_tomorrow: 0 },
    alerts: 2,
    usersAlerted: 1,
    sent: 2,
    failed: 0,
    deadTokens: 0,
    prunedTokens: 0,
  });
});

Deno.test('uyarı yoksa belirteç okunmaz, push gitmez; özet loglanır', async () => {
  const { service, push, tokens, lines } = setup([apiary('Ova', 'u2', 38, 27)], {
    '38.0,27.0': { bozuk: true },
  });
  const summary = await service.run();
  assertEquals(summary.skipped.invalid, 1);
  assertEquals(tokens.requested.length, 0);
  assertEquals(push.batches.length, 0);
  assertEquals(lines.at(-1)?.entry.msg, 'weather_alerts_run');
});
