import { z } from 'zod';

import { AppError, unauthorized } from '../../_shared/http/errors.ts';
import { ok } from '../../_shared/http/response.ts';
import type { Router } from '../../_shared/http/router.ts';
import { parseBody } from '../../_shared/validation/parse.ts';
import {
  createDefaultEntitlementService,
  type EntitlementService,
} from '../services/entitlement.service.ts';

const ids = z.array(z.string().min(1).max(200)).max(100).nullish();
const bodySchema = z.object({
  event: z.looseObject({
    id: z.string().min(1).max(200),
    type: z.string().min(1).max(100),
    event_timestamp_ms: z.number().int().nonnegative(),
    app_user_id: z.string().max(200).nullish(),
    original_app_user_id: z.string().max(200).nullish(),
    aliases: ids,
    entitlement_ids: ids,
    entitlement_id: z.string().min(1).max(200).nullish(),
    expiration_at_ms: z.number().int().nonnegative().nullish(),
    product_id: z.string().max(200).nullish(),
    store: z.string().max(50).nullish(),
    environment: z.string().max(20).nullish(),
    transferred_from: ids,
    transferred_to: ids,
  }),
});

/**
 * POST /revenuecat-webhook — RevenueCat abonelik olayı (TODO.md T6.2). RevenueCat panelinde
 * tanımlanan `Authorization` değeri `REVENUECAT_WEBHOOK_AUTH` ile aynı olmalıdır (yoksa 401;
 * değer tanımlı değilse 503 ve hiçbir olay işlenmez). Bilinen olaylar işlenir, diğerleri yok
 * sayılır; ikisinde de 200 döner ki RevenueCat tekrar denemesin. Hata olursa 500 → tekrar dener.
 */
export function registerWebhookRoute(
  app: Router,
  makeService: () => EntitlementService = createDefaultEntitlementService,
): void {
  app.post('/', async (c) => {
    const service = makeService();
    const auth = service.authorize(c.req.header('authorization'));
    if (auth === 'not_configured') {
      throw new AppError('not_configured', 503, 'Webhook yapılandırılmamış.');
    }
    if (auth === 'unauthorized') throw unauthorized();
    const { event } = await parseBody(c, bodySchema);
    const outcome = await service.handleEvent(event);
    return ok(c, { received: true, outcome: outcome.kind });
  });
}
