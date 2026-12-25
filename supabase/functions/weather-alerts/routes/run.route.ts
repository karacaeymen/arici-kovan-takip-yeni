import { configuredCronSecret, requireCronSecret } from '../../_shared/auth/require-cron-secret.ts';
import { ok } from '../../_shared/http/response.ts';
import type { Router } from '../../_shared/http/router.ts';
import {
  type AlertRunService,
  createDefaultAlertRunService,
} from '../services/alert-run.service.ts';

/**
 * POST /weather-alerts/run — yarın için hava uyarılarını değerlendirir ve push gönderir.
 * Yalnızca pg_cron işi çağırır (`x-cron-secret`); gövde okunmaz. Yanıt yalnızca sayılardır.
 */
export function registerRunRoute(
  app: Router,
  makeService: () => AlertRunService = createDefaultAlertRunService,
  secret: () => string | undefined = configuredCronSecret,
): void {
  app.post('/run', async (c) => {
    requireCronSecret(c, secret());
    return ok(c, await makeService().run());
  });
}
