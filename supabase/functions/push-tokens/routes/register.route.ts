import { z } from 'zod';

import { requireUser } from '../../_shared/auth/require-user.ts';
import { noContent } from '../../_shared/http/response.ts';
import type { Router } from '../../_shared/http/router.ts';
import { parseBody } from '../../_shared/validation/parse.ts';
import {
  createDefaultPushTokenService,
  pushPlatformSchema,
  type PushTokenService,
  pushTokenSchema,
} from '../services/push-token.service.ts';

const bodySchema = z.object({ token: pushTokenSchema, platform: pushPlatformSchema });

/**
 * POST /push-tokens — telefonun Expo push belirtecini oturumdaki kullanıcıya kaydeder.
 * Gövde: `{ token, platform: 'ios' | 'android' }`. Tekrar çağrılabilir; yanıt 204.
 */
export function registerRegisterRoute(
  app: Router,
  makeService: (authorization: string) => PushTokenService = createDefaultPushTokenService,
): void {
  app.post('/', async (c) => {
    const user = requireUser(c);
    const body = await parseBody(c, bodySchema);
    await makeService(user.authorization).register(body);
    return noContent(c);
  });
}
