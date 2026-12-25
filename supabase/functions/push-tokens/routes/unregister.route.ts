import { z } from 'zod';

import { requireUser } from '../../_shared/auth/require-user.ts';
import { noContent } from '../../_shared/http/response.ts';
import type { Router } from '../../_shared/http/router.ts';
import { parseParams } from '../../_shared/validation/parse.ts';
import {
  createDefaultPushTokenService,
  type PushTokenService,
  pushTokenSchema,
} from '../services/push-token.service.ts';

const paramsSchema = z.object({ token: pushTokenSchema });

/**
 * DELETE /push-tokens/:token — belirteci kullanıcının hesabından siler (çıkışta). Belirteç
 * URL'de kodlanmış gelir (`encodeURIComponent`). Kayıt yoksa da 204 döner.
 */
export function registerUnregisterRoute(
  app: Router,
  makeService: (authorization: string) => PushTokenService = createDefaultPushTokenService,
): void {
  app.delete('/:token', async (c) => {
    const user = requireUser(c);
    const { token } = parseParams(c, paramsSchema);
    await makeService(user.authorization).unregister(token);
    return noContent(c);
  });
}
