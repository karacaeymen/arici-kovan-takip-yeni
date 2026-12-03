import { requireUser } from '../../_shared/auth/require-user.ts';
import { ok } from '../../_shared/http/response.ts';
import type { Router } from '../../_shared/http/router.ts';
import {
  createDefaultReferenceManifestService,
  type ReferenceManifestService,
} from '../services/reference-manifest.service.ts';

/** GET /reference-content/manifest — referans tabloları ve sürümleri. */
export function registerManifestRoute(
  app: Router,
  makeService: (
    authorization: string,
  ) => ReferenceManifestService = createDefaultReferenceManifestService,
): void {
  app.get('/manifest', async (c) => {
    const user = requireUser(c);
    const tables = await makeService(user.authorization).getManifest();
    return ok(c, { tables });
  });
}
