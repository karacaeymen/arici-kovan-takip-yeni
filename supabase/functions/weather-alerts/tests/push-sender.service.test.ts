import { assertEquals } from '@std/assert';

import type { PushMessage } from '../providers/expo-push.provider.ts';
import { createPushSenderService } from '../services/push-sender.service.ts';
import { fakeProvider, fakeTokens, memoryLogger } from './fakes.ts';

const msg = (to: string): PushMessage => ({ to, title: 't', body: 'b' });
const many = (n: number) => Array.from({ length: n }, (_, i) => msg(`ExpoPushToken[t${i}]`));

Deno.test('100lük gruplar; hepsi gönderilir', async () => {
  const { provider, batches } = fakeProvider();
  const sender = createPushSenderService({
    provider,
    tokens: fakeTokens().repo,
    logger: memoryLogger().logger,
    pruneDeadTokens: true,
  });
  const summary = await sender.send(many(250));
  assertEquals(
    batches.map((b) => b.length),
    [100, 100, 50],
  );
  assertEquals(summary, { sent: 250, failed: 0, deadTokens: 0, prunedTokens: 0 });
});

Deno.test('boş liste sağlayıcıyı çağırmaz', async () => {
  const { provider, batches } = fakeProvider();
  const sender = createPushSenderService({
    provider,
    tokens: fakeTokens().repo,
    logger: memoryLogger().logger,
    pruneDeadTokens: true,
  });
  assertEquals(await sender.send([]), { sent: 0, failed: 0, deadTokens: 0, prunedTokens: 0 });
  assertEquals(batches.length, 0);
});

Deno.test('başarısız grup sayılır, sonraki grup yine gider', async () => {
  const { provider, batches } = fakeProvider(undefined, [0]);
  const { logger, lines } = memoryLogger();
  const sender = createPushSenderService({
    provider,
    tokens: fakeTokens().repo,
    logger,
    pruneDeadTokens: true,
  });
  const summary = await sender.send(many(150));
  assertEquals(batches.length, 2);
  assertEquals(summary, { sent: 50, failed: 100, deadTokens: 0, prunedTokens: 0 });
  assertEquals(lines[0]?.entry.msg, 'push_batch_failed');
});

Deno.test('ölü belirteçler silinir; diğer hatalar yalnızca sayılır', async () => {
  const { provider } = fakeProvider((m) =>
    m.to.endsWith('dead]')
      ? { status: 'error', message: 'kayıtlı değil', deviceNotRegistered: true }
      : m.to.endsWith('err]')
        ? { status: 'error', message: 'çok büyük', deviceNotRegistered: false }
        : { status: 'ok' },
  );
  const tokens = fakeTokens();
  const sender = createPushSenderService({
    provider,
    tokens: tokens.repo,
    logger: memoryLogger().logger,
    pruneDeadTokens: true,
  });
  const summary = await sender.send([
    msg('ExpoPushToken[ok]'),
    msg('ExpoPushToken[dead]'),
    msg('ExpoPushToken[err]'),
  ]);
  assertEquals(summary, { sent: 1, failed: 2, deadTokens: 1, prunedTokens: 1 });
  assertEquals(tokens.deleted, [['ExpoPushToken[dead]']]);
});

Deno.test('silme kapalıysa ya da başarısızsa fırlatmaz', async () => {
  const dead = () => ({ status: 'error' as const, message: 'x', deviceNotRegistered: true });
  for (const [prune, failDelete, pruned] of [
    [false, false, 0],
    [true, true, 0],
  ] as const) {
    const tokens = fakeTokens([], failDelete);
    const sender = createPushSenderService({
      provider: fakeProvider(dead).provider,
      tokens: tokens.repo,
      logger: memoryLogger().logger,
      pruneDeadTokens: prune,
    });
    const summary = await sender.send([msg('ExpoPushToken[a]')]);
    assertEquals(summary.prunedTokens, pruned);
    assertEquals(summary.deadTokens, 1);
    assertEquals(tokens.deleted.length, prune ? 1 : 0);
  }
});
