import { assertEquals } from '@std/assert';

import { createRouter } from '../../_shared/http/router.ts';
import { fakeJwt, userAuthorization } from '../../_shared/tests/fake-jwt.ts';
import { registerRegisterRoute } from '../routes/register.route.ts';
import { registerUnregisterRoute } from '../routes/unregister.route.ts';
import type { PushTokenService } from '../services/push-token.service.ts';

// Route testi: servis stub'lanır, yalnızca istek → yanıt eşlemesi denenir.
const TOKEN = 'ExponentPushToken[abcDEF123_-xyz]';

function app(failure?: Error) {
  const calls: { op: string; arg: unknown; authorization: string }[] = [];
  const make = (authorization: string): PushTokenService => ({
    register: (input) => {
      calls.push({ op: 'register', arg: input, authorization });
      return failure ? Promise.reject(failure) : Promise.resolve();
    },
    unregister: (token) => {
      calls.push({ op: 'unregister', arg: token, authorization });
      return failure ? Promise.reject(failure) : Promise.resolve();
    },
  });
  const router = createRouter('push-tokens');
  registerRegisterRoute(router, make);
  registerUnregisterRoute(router, make);
  return { router, calls };
}

const post = (router: ReturnType<typeof app>['router'], body: unknown, authorization?: string) =>
  router.request('/push-tokens', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(authorization ? { authorization } : {}) },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

const del = (router: ReturnType<typeof app>['router'], token: string, authorization?: string) =>
  router.request(`/push-tokens/${encodeURIComponent(token)}`, {
    method: 'DELETE',
    headers: authorization ? { authorization } : {},
  });

Deno.test('POST / → 204; servis kullanıcı başlığıyla belirteç ve platformla çağrılır', async () => {
  const { router, calls } = app();
  for (const token of [TOKEN, 'ExpoPushToken[q1]']) {
    const res = await post(router, { token, platform: 'android' }, userAuthorization());
    assertEquals(res.status, 204, token);
  }
  assertEquals(calls[0], {
    op: 'register',
    arg: { token: TOKEN, platform: 'android' },
    authorization: userAuthorization(),
  });
  assertEquals(calls.length, 2);
});

Deno.test('POST / geçersiz gövde → 400, servis çağrılmaz', async () => {
  const { router, calls } = app();
  const bodies: unknown[] = [
    { token: 'abc', platform: 'ios' },
    { token: TOKEN, platform: 'web' },
    { token: TOKEN },
    { platform: 'ios' },
    { token: `ExponentPushToken[${'a'.repeat(201)}]`, platform: 'ios' },
  ];
  for (const body of bodies) {
    const res = await post(router, body, userAuthorization());
    assertEquals(res.status, 400, JSON.stringify(body));
    assertEquals((await res.json()).error.code, 'validation_failed');
  }
  const broken = await post(router, '{', userAuthorization());
  assertEquals(broken.status, 400);
  assertEquals((await broken.json()).error.code, 'bad_request');
  assertEquals(calls.length, 0);
});

Deno.test('DELETE /:token → 204; kodlanmış belirteç çözülerek servise gider', async () => {
  const { router, calls } = app();
  const res = await del(router, TOKEN, userAuthorization());
  assertEquals(res.status, 204);
  assertEquals(calls, [{ op: 'unregister', arg: TOKEN, authorization: userAuthorization() }]);
});

Deno.test('DELETE geçersiz belirteç → 400; belirteçsiz → 404; servis çağrılmaz', async () => {
  const { router, calls } = app();
  const invalid = await del(router, 'abc', userAuthorization());
  assertEquals(invalid.status, 400);
  assertEquals((await invalid.json()).error.code, 'validation_failed');
  const missing = await router.request('/push-tokens', {
    method: 'DELETE',
    headers: { authorization: userAuthorization() },
  });
  assertEquals(missing.status, 404);
  await missing.body?.cancel();
  assertEquals(calls.length, 0);
});

Deno.test('oturum yoksa ya da anon anahtarıyla 401, servis çağrılmaz', async () => {
  const { router, calls } = app();
  for (const authorization of [undefined, `Bearer ${fakeJwt({ role: 'anon' })}`]) {
    const created = await post(router, { token: TOKEN, platform: 'ios' }, authorization);
    assertEquals(created.status, 401);
    assertEquals((await created.json()).error.code, 'unauthorized');
    const removed = await del(router, TOKEN, authorization);
    assertEquals(removed.status, 401);
    await removed.body?.cancel();
  }
  assertEquals(calls.length, 0);
});

Deno.test('beklenmeyen hata → 500 internal_error', async () => {
  const { router } = app(new Error('patladı'));
  const created = await post(router, { token: TOKEN, platform: 'ios' }, userAuthorization());
  assertEquals(created.status, 500);
  assertEquals((await created.json()).error.code, 'internal_error');
  const removed = await del(router, TOKEN, userAuthorization());
  assertEquals(removed.status, 500);
  assertEquals((await removed.json()).error.code, 'internal_error');
});

Deno.test('CORS ön isteği DELETE için de yanıtlanır', async () => {
  const { router } = app();
  const res = await router.request(`/push-tokens/${encodeURIComponent(TOKEN)}`, {
    method: 'OPTIONS',
    headers: { origin: 'http://localhost', 'access-control-request-method': 'DELETE' },
  });
  assertEquals(res.status, 204);
  assertEquals(res.headers.get('access-control-allow-origin'), '*');
});
