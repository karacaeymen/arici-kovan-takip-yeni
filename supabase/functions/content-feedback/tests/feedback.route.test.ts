import { assertEquals } from '@std/assert';

import { createRouter } from '../../_shared/http/router.ts';
import { fakeJwt, userAuthorization } from '../../_shared/tests/fake-jwt.ts';
import { registerFeedbackRoute } from '../routes/feedback.route.ts';
import type {
  ContentFeedbackService,
  FeedbackInput,
  FeedbackOutcome,
} from '../services/content-feedback.service.ts';

// Route testi: servis stub'lanır, yalnızca istek → yanıt eşlemesi denenir.
const ID = '00000000-0000-4000-8000-0000000000f1';

const body: FeedbackInput = {
  id: ID,
  contentType: 'rule',
  contentKey: 'spring-check',
  reason: 'too_early',
  comment: 'Bizde mart sonunda yapılır',
  climateProfileCode: 'karadeniz_dogu',
  suggestedOn: '2027-03-01',
  createdAt: '2026-12-25T09:00:00.000Z',
};

function app(outcome: FeedbackOutcome | Error = { kind: 'recorded', id: ID }) {
  const received: { input?: FeedbackInput; authorization?: string } = {};
  const router = createRouter('content-feedback');
  registerFeedbackRoute(router, (authorization): ContentFeedbackService => {
    received.authorization = authorization;
    return {
      record: (input) => {
        received.input = input;
        return outcome instanceof Error ? Promise.reject(outcome) : Promise.resolve(outcome);
      },
    };
  });
  return { router, received };
}

const post = (
  router: ReturnType<typeof app>['router'],
  payload: unknown,
  authorization: string | undefined = userAuthorization(),
  path = '/content-feedback',
) =>
  router.request(path, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(authorization ? { authorization } : {}),
    },
    body: typeof payload === 'string' ? payload : JSON.stringify(payload),
  });

Deno.test(
  'POST → 201 { id }; servis kullanıcı başlığıyla ve doğrulanmış gövdeyle çağrılır',
  async () => {
    const { router, received } = app();
    const res = await post(router, body);
    assertEquals(res.status, 201);
    assertEquals(await res.json(), { id: ID });
    assertEquals(received.authorization, userAuthorization());
    assertEquals(received.input, body);
  },
);

Deno.test('isteğe bağlı alanlar boş bırakılınca null olur; sondaki / da kabul edilir', async () => {
  const { router, received } = app();
  const minimal = {
    id: ID,
    contentType: 'reference_item',
    contentKey: 'nectar_flows:kekik',
    reason: 'not_applicable',
    createdAt: '2026-12-25T12:00:00+03:00',
  } as const;
  const res = await post(router, minimal, userAuthorization(), '/content-feedback/');
  assertEquals(res.status, 201);
  assertEquals(received.input, {
    ...minimal,
    comment: null,
    climateProfileCode: null,
    suggestedOn: null,
  });
});

Deno.test('not baştan ve sondan kırpılır', async () => {
  const { router, received } = app();
  await post(router, { ...body, comment: '  erken  ' });
  assertEquals(received.input?.comment, 'erken');
});

Deno.test('oturum yoksa ya da anon anahtarıyla 401, servis çağrılmaz', async () => {
  const { router, received } = app();
  for (const authorization of ['', `Bearer ${fakeJwt({ role: 'anon' })}`]) {
    const res = await post(router, body, authorization);
    assertEquals(res.status, 401);
    assertEquals((await res.json()).error.code, 'unauthorized');
  }
  assertEquals(received.input, undefined);
});

Deno.test('geçersiz gövde → 400 validation_failed, servis çağrılmaz', async () => {
  const { router, received } = app();
  const invalid: Record<string, unknown>[] = [
    { ...body, id: 'abc' },
    { ...body, contentType: 'video' },
    { ...body, contentKey: 'Spring Check' },
    { ...body, contentKey: 'nectar_flows:kekik' },
    { ...body, contentType: 'reference_item', contentKey: 'kekik' },
    { ...body, reason: 'wrong' },
    { ...body, comment: '   ' },
    { ...body, comment: 'a'.repeat(501) },
    { ...body, climateProfileCode: '39.9,32.9' },
    { ...body, suggestedOn: '2027-13-01' },
    { ...body, createdAt: '2026-12-25 09:00' },
    { ...body, createdAt: undefined },
  ];
  for (const payload of invalid) {
    const res = await post(router, payload);
    assertEquals(res.status, 400, JSON.stringify(payload));
    assertEquals((await res.json()).error.code, 'validation_failed');
  }
  assertEquals(received.input, undefined);
});

Deno.test('JSON olmayan gövde → 400 bad_request', async () => {
  const res = await post(app().router, '{bozuk');
  assertEquals(res.status, 400);
  assertEquals((await res.json()).error.code, 'bad_request');
});

Deno.test('ileri tarihli bildirim → 422 created_in_future', async () => {
  const res = await post(app({ kind: 'created_in_future' }).router, body);
  assertEquals(res.status, 422);
  assertEquals((await res.json()).error.code, 'created_in_future');
});

Deno.test('beklenmeyen hata → 500 internal_error', async () => {
  const res = await post(app(new Error('patladı')).router, body);
  assertEquals(res.status, 500);
  assertEquals((await res.json()).error.code, 'internal_error');
});

Deno.test('GET → 404; CORS ön isteği yanıtlanır', async () => {
  const { router } = app();
  const get = await router.request('/content-feedback', {
    headers: { authorization: userAuthorization() },
  });
  assertEquals(get.status, 404);
  await get.body?.cancel();
  const preflight = await router.request('/content-feedback', { method: 'OPTIONS' });
  assertEquals(preflight.status, 204);
  assertEquals(preflight.headers.get('access-control-allow-origin'), '*');
});
