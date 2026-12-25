import { z } from 'zod';

import { requireUser } from '../../_shared/auth/require-user.ts';
import { unauthorized } from '../../_shared/http/errors.ts';
import { ok } from '../../_shared/http/response.ts';
import type { Router } from '../../_shared/http/router.ts';
import { parseBody } from '../../_shared/validation/parse.ts';
import {
  type AccountDeletionService,
  createDefaultAccountDeletionService,
} from '../services/account-deletion.service.ts';

/** Yanlışlıkla gelen boş bir istek hesabı silmesin diye istemci onayı açıkça gönderir. */
const bodySchema = z.object({ confirm: z.literal(true) });

/**
 * POST /delete-account — oturum açmış kullanıcının hesabını ve bütün verisini kalıcı olarak siler.
 * Gövde `{ "confirm": true }` olmalı (yoksa 400). Belirteç geçersizse 401. Başarıda
 * `{ "deleted": true }` döner; istemci bundan sonra yerel veriyi ve oturumu temizler.
 */
export function registerDeleteAccountRoute(
  app: Router,
  makeService: () => AccountDeletionService = createDefaultAccountDeletionService,
): void {
  app.post('/', async (c) => {
    const user = requireUser(c);
    await parseBody(c, bodySchema);
    const outcome = await makeService().deleteAccount(user);
    switch (outcome.kind) {
      case 'deleted':
        return ok(c, { deleted: true });
      case 'unauthorized':
        throw unauthorized();
    }
  });
}
