import { assertEquals } from '@std/assert';

import { CRON_SECRET_HEADER } from '../../_shared/auth/require-cron-secret.ts';
import { createRouter } from '../../_shared/http/router.ts';
import { registerRunRoute } from '../routes/run.route.ts';
import type { AlertRunService, RunSummary } from '../services/alert-run.service.ts';

const SECRET = 'x'.repeat(40);
const SUMMARY = { apiaries: 1, sent: 1 } as unknown as RunSummary;

function app(secret: string | undefined) {
  let runs = 0;
  const service: AlertRunService = {
    run: () => {
      runs += 1;
      return Promise.resolve(SUMMARY);
    },
  };
  const router = createRouter('weather-alerts');
  registerRunRoute(
    router,
    () => service,
    () => secret,
  );
  return { router, runs: () => runs };
}

const post = (router: ReturnType<typeof app>['router'], header?: string) =>
  router.request('/weather-alerts/run', {
    method: 'POST',
    headers: header === undefined ? {} : { [CRON_SECRET_HEADER]: header },
  });

Deno.test('doğru anahtar → 200 ve özet', async () => {
  const { router, runs } = app(SECRET);
  const res = await post(router, SECRET);
  assertEquals(res.status, 200);
  assertEquals(await res.json(), SUMMARY);
  assertEquals(runs(), 1);
});

Deno.test('anahtar yok ya da yanlış → 401, servis çalışmaz', async () => {
  const { router, runs } = app(SECRET);
  for (const header of [undefined, '', `${SECRET}y`, SECRET.slice(1)]) {
    const res = await post(router, header);
    assertEquals(res.status, 401, String(header));
    await res.body?.cancel();
  }
  assertEquals(runs(), 0);
});

Deno.test('sunucuda anahtar yok ya da kısa → 503, servis çalışmaz', async () => {
  for (const secret of [undefined, '', 'short']) {
    const { router, runs } = app(secret);
    const res = await post(router, secret ?? 'a');
    assertEquals(res.status, 503);
    assertEquals((await res.json()).error.code, 'cron_not_configured');
    assertEquals(runs(), 0);
  }
});

Deno.test('GET desteklenmez', async () => {
  const { router } = app(SECRET);
  const res = await router.request('/weather-alerts/run', {
    headers: { [CRON_SECRET_HEADER]: SECRET },
  });
  assertEquals(res.status, 404);
  await res.body?.cancel();
});
