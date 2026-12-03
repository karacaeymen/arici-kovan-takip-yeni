import { z } from 'zod';

import { requireUser } from '../../_shared/auth/require-user.ts';
import { notFound } from '../../_shared/http/errors.ts';
import { ok } from '../../_shared/http/response.ts';
import type { Router } from '../../_shared/http/router.ts';
import { parseParams } from '../../_shared/validation/parse.ts';
import {
  createDefaultReferenceContentService,
  type ReferenceContentService,
} from '../services/reference-content.service.ts';

// Tablo adı veritabanındaki kuralla aynı: küçük harf, rakam ve alt çizgi.
const paramsSchema = z.object({ table: z.string().regex(/^[a-z][a-z0-9_]{1,62}$/) });

/** GET /reference-content/:table — tek referans tablosunun sürümü ve içeriği. */
export function registerContentRoute(
  app: Router,
  makeService: (
    authorization: string,
  ) => ReferenceContentService = createDefaultReferenceContentService,
): void {
  app.get('/:table', async (c) => {
    const user = requireUser(c);
    const { table } = parseParams(c, paramsSchema);
    const content = await makeService(user.authorization).getTable(table);
    if (!content) throw notFound('Referans tablosu bulunamadı.');
    return ok(c, content);
  });
}
