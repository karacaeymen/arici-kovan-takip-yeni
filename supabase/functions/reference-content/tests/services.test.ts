import { assertEquals, assertRejects } from '@std/assert';

import type { ReferenceRepository } from '../repositories/reference.repository.ts';
import { createReferenceContentService } from '../services/reference-content.service.ts';
import { createReferenceManifestService } from '../services/reference-manifest.service.ts';

function fakeRepo(overrides: Partial<ReferenceRepository> = {}): ReferenceRepository {
  return {
    listTables: () =>
      Promise.resolve([
        { name: 'climate_profiles', version: 3, updated_at: '2026-12-03T10:00:00+00:00' },
        { name: 'nectar_flows', version: 0, updated_at: '2026-12-01T10:00:00+00:00' },
      ]),
    getTable: (name) =>
      Promise.resolve(
        name === 'climate_profiles'
          ? {
              version: 3,
              items: [
                { code: 'ic_anadolu', sort_order: 1, data: { name: 'İç Anadolu' } },
                { code: 'ege', sort_order: 2, data: { name: 'Ege' } },
              ],
            }
          : null,
      ),
    ...overrides,
  };
}

Deno.test('manifest: satırları camelCase olarak döndürür', async () => {
  const manifest = await createReferenceManifestService({ repository: fakeRepo() }).getManifest();
  assertEquals(manifest, [
    { name: 'climate_profiles', version: 3, updatedAt: '2026-12-03T10:00:00+00:00' },
    { name: 'nectar_flows', version: 0, updatedAt: '2026-12-01T10:00:00+00:00' },
  ]);
});

Deno.test('içerik: sürüm ve öğeler, sıra korunur', async () => {
  const content = await createReferenceContentService({ repository: fakeRepo() }).getTable(
    'climate_profiles',
  );
  assertEquals(content, {
    table: 'climate_profiles',
    version: 3,
    items: [
      { code: 'ic_anadolu', sortOrder: 1, data: { name: 'İç Anadolu' } },
      { code: 'ege', sortOrder: 2, data: { name: 'Ege' } },
    ],
  });
});

Deno.test('içerik: olmayan tablo için null', async () => {
  const service = createReferenceContentService({ repository: fakeRepo() });
  assertEquals(await service.getTable('olmayan'), null);
});

Deno.test('veritabanı hatası yukarı iletilir', async () => {
  const failing = fakeRepo({
    listTables: () => Promise.reject(new Error('bağlantı yok')),
    getTable: () => Promise.reject(new Error('bağlantı yok')),
  });
  await assertRejects(() => createReferenceManifestService({ repository: failing }).getManifest());
  await assertRejects(() => createReferenceContentService({ repository: failing }).getTable('x1'));
});
