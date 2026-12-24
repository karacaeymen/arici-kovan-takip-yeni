import { assertEquals } from '@std/assert';

import { createRouter } from '../../_shared/http/router.ts';
import { fakeJwt, userAuthorization } from '../../_shared/tests/fake-jwt.ts';
import { registerForecastRoute } from '../routes/forecast.route.ts';
import type {
  ForecastOutcome,
  ForecastResult,
  ForecastService,
} from '../services/forecast.service.ts';
import { sampleForecast } from './fakes.ts';

// Route testi: servis stub'lanır, yalnızca istek → yanıt eşlemesi denenir.
const APIARY = '00000000-0000-4000-8000-0000000000a1';

const result: ForecastResult = {
  apiaryId: APIARY,
  provider: 'open-meteo',
  fetchedAt: '2026-12-24T09:10:00.000Z',
  expiresAt: '2026-12-24T10:10:00.000Z',
  stale: false,
  forecast: sampleForecast(),
};

function app(outcome: ForecastOutcome | Error = { kind: 'ok', result }) {
  const received: { apiaryId?: string; authorization?: string } = {};
  const router = createRouter('weather-forecast');
  registerForecastRoute(router, (authorization): ForecastService => {
    received.authorization = authorization;
    return {
      getForecast: (apiaryId) => {
        received.apiaryId = apiaryId;
        return outcome instanceof Error ? Promise.reject(outcome) : Promise.resolve(outcome);
      },
    };
  });
  return { router, received };
}

const get = (router: ReturnType<typeof app>['router'], path: string, authorization?: string) =>
  router.request(`/weather-forecast${path}`, authorization ? { headers: { authorization } } : {});

Deno.test(
  'GET /:apiaryId → 200; tahmin ve meta alanları, servis kullanıcı başlığıyla kurulur',
  async () => {
    const { router, received } = app();
    const res = await get(router, `/${APIARY}`, userAuthorization());
    assertEquals(res.status, 200);
    assertEquals(await res.json(), result);
    assertEquals(received, { apiaryId: APIARY, authorization: userAuthorization() });
  },
);

Deno.test('bayat önbellek stale: true ile 200 döner', async () => {
  const { router } = app({ kind: 'ok', result: { ...result, stale: true } });
  const res = await get(router, `/${APIARY}`, userAuthorization());
  assertEquals(res.status, 200);
  assertEquals((await res.json()).stale, true);
});

Deno.test('oturum yoksa ya da anon anahtarıyla 401, servis çağrılmaz', async () => {
  const { router, received } = app();
  for (const authorization of [undefined, `Bearer ${fakeJwt({ role: 'anon' })}`]) {
    const res = await get(router, `/${APIARY}`, authorization);
    assertEquals(res.status, 401);
    assertEquals((await res.json()).error.code, 'unauthorized');
  }
  assertEquals(received.apiaryId, undefined);
});

Deno.test('geçersiz arılık kimliği → 400 validation_failed, servis çağrılmaz', async () => {
  const { router, received } = app();
  for (const id of ['abc', '123', `${APIARY}x`]) {
    const res = await get(router, `/${id}`, userAuthorization());
    assertEquals(res.status, 400, id);
    assertEquals((await res.json()).error.code, 'validation_failed');
  }
  assertEquals(received.apiaryId, undefined);
});

Deno.test('servis sonuçları HTTP durumlarına çevrilir', async () => {
  const cases: [ForecastOutcome, number, string][] = [
    [{ kind: 'apiary_not_found' }, 404, 'not_found'],
    [{ kind: 'location_missing' }, 422, 'apiary_location_missing'],
    [{ kind: 'unavailable' }, 503, 'weather_unavailable'],
  ];
  for (const [outcome, status, code] of cases) {
    const res = await get(app(outcome).router, `/${APIARY}`, userAuthorization());
    assertEquals(res.status, status, outcome.kind);
    assertEquals((await res.json()).error.code, code);
  }
});

Deno.test('beklenmeyen hata → 500 internal_error', async () => {
  const res = await get(app(new Error('patladı')).router, `/${APIARY}`, userAuthorization());
  assertEquals(res.status, 500);
  assertEquals((await res.json()).error.code, 'internal_error');
});

Deno.test('arılık kimliği olmadan → 404; CORS ön isteği yanıtlanır', async () => {
  const { router } = app();
  const missing = await get(router, '', userAuthorization());
  assertEquals(missing.status, 404);
  await missing.body?.cancel();
  const preflight = await router.request(`/weather-forecast/${APIARY}`, { method: 'OPTIONS' });
  assertEquals(preflight.status, 204);
  assertEquals(preflight.headers.get('access-control-allow-origin'), '*');
});
