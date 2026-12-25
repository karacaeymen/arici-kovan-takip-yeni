import { assertEquals } from '@std/assert';

import { createRouter } from '../../_shared/http/router.ts';
import { registerWebhookRoute } from '../routes/webhook.route.ts';
import {
  type EntitlementOutcome,
  type RevenueCatEvent,
  safeEqual,
} from '../services/entitlement.service.ts';

// Route testi: servis stub'lanır; yalnızca yetki, doğrulama ve yanıt eşlemesi denenir.
const SECRET = 'Bearer test-gizli-deger-1234567890';

function app(
  outcome: EntitlementOutcome | Error = { kind: 'applied', userId: 'u', entitlementIds: ['pro'] },
  secret: string | null = SECRET,
) {
  const received: RevenueCatEvent[] = [];
  const router = createRouter('revenuecat-webhook');
  registerWebhookRoute(router, () => ({
    authorize: (header) => {
      if (secret === null) return 'not_configured';
      return header !== undefined && safeEqual(header, secret) ? 'ok' : 'unauthorized';
    },
    handleEvent: (event) => {
      received.push(event);
      return outcome instanceof Error ? Promise.reject(outcome) : Promise.resolve(outcome);
    },
  }));
  return { router, received };
}

const body = {
  api_version: '1.0',
  event: { id: 'olay-1', type: 'INITIAL_PURCHASE', event_timestamp_ms: 1, extra: 'yeni alan' },
};

const post = (
  router: ReturnType<typeof app>['router'],
  payload: unknown,
  authorization: string | null = SECRET,
) =>
  router.request('/revenuecat-webhook', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(authorization ? { authorization } : {}) },
    body: typeof payload === 'string' ? payload : JSON.stringify(payload),
  });

Deno.test('doğru yetkiyle olay servise gider → 200', async () => {
  const { router, received } = app();
  const res = await post(router, body);
  assertEquals(res.status, 200);
  assertEquals(await res.json(), { received: true, outcome: 'applied' });
  assertEquals(received.length, 1);
  assertEquals(received[0]?.id, 'olay-1');
});

Deno.test('yok sayılan olay da 200 döner (RevenueCat tekrar denemesin)', async () => {
  const res = await post(app({ kind: 'ignored', reason: 'test' }).router, body);
  assertEquals(res.status, 200);
  assertEquals(await res.json(), { received: true, outcome: 'ignored' });
});

Deno.test('yetki yoksa ya da yanlışsa 401, servis çağrılmaz', async () => {
  for (const auth of [null, 'Bearer yanlis', `${SECRET}x`]) {
    const { router, received } = app();
    const res = await post(router, body, auth);
    assertEquals(res.status, 401);
    await res.body?.cancel();
    assertEquals(received.length, 0);
  }
});

Deno.test('gizli değer tanımlı değilse 503, servis çağrılmaz', async () => {
  const { router, received } = app(undefined, null);
  const res = await post(router, body, 'Bearer herhangi');
  assertEquals(res.status, 503);
  assertEquals((await res.json()).error.code, 'not_configured');
  assertEquals(received.length, 0);
});

Deno.test('geçersiz gövde 400', async () => {
  for (const payload of ['{', { event: { id: 'x' } }, {}]) {
    const { router, received } = app();
    const res = await post(router, payload);
    assertEquals(res.status, 400);
    await res.body?.cancel();
    assertEquals(received.length, 0);
  }
});

Deno.test('servis hatası 500 (RevenueCat tekrar dener)', async () => {
  const res = await post(app(new Error('db')).router, body);
  assertEquals(res.status, 500);
  await res.body?.cancel();
});
