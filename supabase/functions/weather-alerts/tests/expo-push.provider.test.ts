import { assertEquals, assertRejects } from '@std/assert';

import { createExpoPushProvider, EXPO_PUSH_URL } from '../providers/expo-push.provider.ts';

const message = { to: 'ExpoPushToken[a]', title: 't', body: 'b' };

function fakeFetch(status: number, body: unknown) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fn = ((url: string, init: RequestInit) => {
    calls.push({ url, init });
    return Promise.resolve(new Response(JSON.stringify(body), { status }));
  }) as unknown as typeof fetch;
  return { fn, calls };
}

Deno.test('biletleri sırayla çevirir; DeviceNotRegistered işaretlenir', async () => {
  const { fn, calls } = fakeFetch(200, {
    data: [
      { status: 'ok', id: 'x' },
      { status: 'error', message: 'yok', details: { error: 'DeviceNotRegistered' } },
      { status: 'error', message: 'büyük', details: { error: 'MessageTooBig' } },
    ],
  });
  const tickets = await createExpoPushProvider(fn).send([message, message, message]);
  assertEquals(tickets, [
    { status: 'ok' },
    { status: 'error', message: 'yok', deviceNotRegistered: true },
    { status: 'error', message: 'büyük', deviceNotRegistered: false },
  ]);
  assertEquals(calls[0]?.url, EXPO_PUSH_URL);
  assertEquals(JSON.parse(String(calls[0]?.init.body)), [message, message, message]);
});

Deno.test('boş liste istek atmaz; 100den fazlası reddedilir', async () => {
  const { fn, calls } = fakeFetch(200, { data: [] });
  assertEquals(await createExpoPushProvider(fn).send([]), []);
  assertEquals(calls.length, 0);
  await assertRejects(() => createExpoPushProvider(fn).send(Array(101).fill(message)));
});

Deno.test('HTTP hatası ve beklenmeyen yanıt reddedilir', async () => {
  await assertRejects(() => createExpoPushProvider(fakeFetch(500, {}).fn).send([message]));
  await assertRejects(() =>
    createExpoPushProvider(fakeFetch(200, { data: [] }).fn).send([message]),
  );
});
