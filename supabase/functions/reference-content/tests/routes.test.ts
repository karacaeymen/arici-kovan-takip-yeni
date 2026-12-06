import { assertEquals } from '@std/assert';

import { createRouter } from '../../_shared/http/router.ts';
import { userAuthorization } from '../../_shared/tests/fake-jwt.ts';
import { registerContentRoute } from '../routes/content.route.ts';
import { registerManifestRoute } from '../routes/manifest.route.ts';
import type {
  ReferenceContentService,
  ReferenceTableContent,
} from '../services/reference-content.service.ts';
import type {
  ManifestEntry,
  ReferenceManifestService,
} from '../services/reference-manifest.service.ts';

const manifest: ManifestEntry[] = [
  { name: 'climate_profiles', version: 3, updatedAt: '2026-12-03T10:00:00+00:00' },
];
const content: ReferenceTableContent = {
  table: 'climate_profiles',
  version: 3,
  items: [{ code: 'ege', sortOrder: 1, data: { name: 'Ege' } }],
};

function app(tables: Record<string, ReferenceTableContent> = { climate_profiles: content }) {
  const received: { table?: string; authorization?: string } = {};
  const router = createRouter('reference-content');
  registerManifestRoute(router, (authorization): ReferenceManifestService => {
    received.authorization = authorization;
    return { getManifest: () => Promise.resolve(manifest) };
  });
  registerContentRoute(router, (): ReferenceContentService => ({
    getTable: (name) => {
      received.table = name;
      return Promise.resolve(tables[name] ?? null);
    },
  }));
  return { router, received };
}

const get = (router: ReturnType<typeof app>['router'], path: string, auth = true) =>
  router.request(
    `/reference-content${path}`,
    auth ? { headers: { authorization: userAuthorization() } } : {},
  );

Deno.test('GET /manifest → 200; tablolar ve sürümleri', async () => {
  const { router, received } = app();
  const res = await get(router, '/manifest');
  assertEquals(res.status, 200);
  assertEquals(await res.json(), { tables: manifest });
  assertEquals(received.authorization, userAuthorization());
});

Deno.test('GET /:table → 200; sürüm ve içerik', async () => {
  const { router, received } = app();
  const res = await get(router, '/climate_profiles');
  assertEquals(res.status, 200);
  assertEquals(await res.json(), content);
  assertEquals(received.table, 'climate_profiles');
});

Deno.test('olmayan tablo → 404', async () => {
  const { router } = app();
  const res = await get(router, '/nectar_flows');
  assertEquals(res.status, 404);
  assertEquals((await res.json()).error.code, 'not_found');
});

Deno.test('geçersiz tablo adı → 400 ve servis çağrılmaz', async () => {
  const { router, received } = app();
  for (const name of ['Iklim', '1abc', 'a', 'iklim-profili']) {
    const res = await get(router, `/${name}`);
    assertEquals(res.status, 400, name);
    await res.body?.cancel();
  }
  assertEquals(received.table, undefined);
});

Deno.test('oturum yoksa 401', async () => {
  const { router } = app();
  for (const path of ['/manifest', '/climate_profiles']) {
    const res = await get(router, path, false);
    assertEquals(res.status, 401, path);
    await res.body?.cancel();
  }
});
