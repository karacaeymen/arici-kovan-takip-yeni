import { assertEquals, assertRejects } from '@std/assert';

import type { PushTokenRepository } from '../repositories/push-token.repository.ts';
import { createPushTokenService } from '../services/push-token.service.ts';

const TOKEN = 'ExponentPushToken[abc]';

function fakeRepository(removed = 1) {
  const calls: unknown[][] = [];
  const repository: PushTokenRepository = {
    register: (...args) => {
      calls.push(['register', ...args]);
      return Promise.resolve();
    },
    remove: (...args) => {
      calls.push(['remove', ...args]);
      return Promise.resolve(removed);
    },
  };
  return { repository, calls };
}

Deno.test("register belirteci ve platformu repository'ye iletir", async () => {
  const { repository, calls } = fakeRepository();
  await createPushTokenService({ repository }).register({ token: TOKEN, platform: 'ios' });
  assertEquals(calls, [['register', TOKEN, 'ios']]);
});

Deno.test('unregister kayıt olsa da olmasa da başarıyla biter', async () => {
  for (const removed of [1, 0]) {
    const { repository, calls } = fakeRepository(removed);
    await createPushTokenService({ repository }).unregister(TOKEN);
    assertEquals(calls, [['remove', TOKEN]]);
  }
});

Deno.test('repository hatası yukarı iletilir (route 500 döner)', async () => {
  const repository: PushTokenRepository = {
    register: () => Promise.reject(new Error('db')),
    remove: () => Promise.reject(new Error('db')),
  };
  const service = createPushTokenService({ repository });
  await assertRejects(() => service.register({ token: TOKEN, platform: 'android' }), Error, 'db');
  await assertRejects(() => service.unregister(TOKEN), Error, 'db');
});
