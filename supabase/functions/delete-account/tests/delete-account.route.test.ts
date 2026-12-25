import { assertEquals } from '@std/assert';

import type { AuthContext } from '../../_shared/auth/require-user.ts';
import { createRouter } from '../../_shared/http/router.ts';
import { fakeJwt, userAuthorization } from '../../_shared/tests/fake-jwt.ts';
import { registerDeleteAccountRoute } from '../routes/delete-account.route.ts';
import type { AccountDeletionOutcome } from '../services/account-deletion.service.ts';

// Route testi: servis stub'lanır, yalnızca istek → yanıt eşlemesi denenir.
const USER = '00000000-0000-4000-8000-0000000000aa';

function app(outcome: AccountDeletionOutcome | Error = { kind: 'deleted' }) {
  const received: AuthContext[] = [];
  const router = createRouter('delete-account');
  registerDeleteAccountRoute(router, () => ({
    deleteAccount: (user) => {
      received.push(user);
      return outcome instanceof Error ? Promise.reject(outcome) : Promise.resolve(outcome);
    },
  }));
  return { router, received };
}

const post = (
  router: ReturnType<typeof app>['router'],
  body: unknown,
  authorization: string | undefined = userAuthorization(USER),
  path = '/delete-account',
) =>
  router.request(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(authorization ? { authorization } : {}) },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

Deno.test('POST /delete-account { confirm: true } → 200 { deleted: true }', async () => {
  const { router, received } = app();
  const res = await post(router, { confirm: true });
  assertEquals(res.status, 200);
  assertEquals(await res.json(), { deleted: true });
  assertEquals(received, [{ userId: USER, authorization: userAuthorization(USER) }]);
});

Deno.test('sondaki eğik çizgiyle de çalışır', async () => {
  const res = await post(app().router, { confirm: true }, undefined, '/delete-account/');
  assertEquals(res.status, 200);
  await res.body?.cancel();
});

Deno.test('onay yoksa, yanlışsa ya da gövde JSON değilse 400, servis çağrılmaz', async () => {
  const { router, received } = app();
  for (const body of [{}, { confirm: false }, { confirm: 'true' }, 'silsene']) {
    const res = await post(router, body);
    assertEquals(res.status, 400, JSON.stringify(body));
    await res.body?.cancel();
  }
  assertEquals(received, []);
});

Deno.test('oturum yoksa ya da anon anahtarıyla 401, servis çağrılmaz', async () => {
  const { router, received } = app();
  for (const authorization of ['', `Bearer ${fakeJwt({ role: 'anon' })}`]) {
    const res = await post(router, { confirm: true }, authorization);
    assertEquals(res.status, 401);
    assertEquals((await res.json()).error.code, 'unauthorized');
  }
  assertEquals(received, []);
});

Deno.test('servis belirteci reddederse 401', async () => {
  const res = await post(app({ kind: 'unauthorized' }).router, { confirm: true });
  assertEquals(res.status, 401);
  assertEquals((await res.json()).error.code, 'unauthorized');
});

Deno.test('beklenmeyen hata → 500 internal_error', async () => {
  const res = await post(app(new Error('patladı')).router, { confirm: true });
  assertEquals(res.status, 500);
  assertEquals((await res.json()).error.code, 'internal_error');
});

Deno.test('yalnızca POST; GET → 404, CORS ön isteği yanıtlanır', async () => {
  const { router, received } = app();
  const get = await router.request('/delete-account', {
    headers: { authorization: userAuthorization(USER) },
  });
  assertEquals(get.status, 404);
  await get.body?.cancel();
  const preflight = await router.request('/delete-account', { method: 'OPTIONS' });
  assertEquals(preflight.status, 204);
  assertEquals(received, []);
});
