import type {
  ReferenceContentClient,
  ReferenceManifestEntry,
  ReferenceTableContent,
} from '../../data/api/reference-content.client';
import { SyncRequestError } from '../../data/api/sync.client';
import { createReferenceCacheRepository } from '../../data/repositories/ReferenceCacheRepository';
import { createFixedClock } from '../../lib/clock';
import { createTestDatabase } from '../../test-utils/test-database';

import { createReferenceContentService } from './ReferenceContentService';

jest.mock('expo-secure-store', () => ({}));

const T0 = '2026-12-03T10:00:00.000Z';
const item = (code: string, sortOrder = 1) => ({ code, sortOrder, data: { name: code } });

/** Sahte sunucu: tablolar ve sürümleri değiştirilebilir. */
function fakeServer(initial: Record<string, ReferenceTableContent>) {
  const tables = { ...initial };
  const client = {
    getManifest: jest.fn(async (): Promise<ReferenceManifestEntry[]> =>
      Object.values(tables).map((t) => ({ name: t.table, version: t.version, updatedAt: T0 })),
    ),
    getTable: jest.fn(async (name: string) => tables[name] ?? null),
  } satisfies ReferenceContentClient;
  return { client, tables };
}

const table = (name: string, version: number, items = [item(`${name}_1`)]) => ({
  table: name,
  version,
  items,
});

function setup(initial: Record<string, ReferenceTableContent>) {
  const server = fakeServer(initial);
  const cache = createReferenceCacheRepository(createTestDatabase());
  const service = createReferenceContentService({
    client: server.client,
    cache,
    clock: createFixedClock(T0),
  });
  return { ...server, cache, service };
}

describe('ReferenceContentService', () => {
  it('ilk kontrolde bütün tabloları indirip önbelleğe yazar', async () => {
    const t = setup({
      climate_profiles: table('climate_profiles', 3, [item('ic_anadolu', 1), item('ege', 2)]),
      nectar_flows: table('nectar_flows', 1),
    });

    await expect(t.service.refresh()).resolves.toEqual({
      updated: ['climate_profiles', 'nectar_flows'],
      removed: [],
    });

    expect(t.cache.getVersions()).toEqual({ climate_profiles: 3, nectar_flows: 1 });
    expect(t.service.getItems('climate_profiles').map((i) => i.code)).toEqual([
      'ic_anadolu',
      'ege',
    ]);
  });

  it('yalnızca sürümü değişen tabloyu indirir', async () => {
    const t = setup({
      climate_profiles: table('climate_profiles', 3),
      nectar_flows: table('nectar_flows', 1),
    });
    await t.service.refresh();
    t.client.getTable.mockClear();

    t.tables.nectar_flows = table('nectar_flows', 2, [item('kekik')]);
    await expect(t.service.refresh()).resolves.toEqual({ updated: ['nectar_flows'], removed: [] });

    expect(t.client.getTable).toHaveBeenCalledTimes(1);
    expect(t.client.getTable).toHaveBeenCalledWith('nectar_flows');
    expect(t.service.getItems('nectar_flows')).toEqual([item('kekik')]);
  });

  it('hiçbir şey değişmediyse yalnızca manifest okunur', async () => {
    const t = setup({ climate_profiles: table('climate_profiles', 3) });
    await t.service.refresh();
    t.client.getTable.mockClear();

    await expect(t.service.refresh()).resolves.toEqual({ updated: [], removed: [] });
    expect(t.client.getTable).not.toHaveBeenCalled();
  });

  it('sunucudan kaldırılan tabloyu önbellekten siler', async () => {
    const t = setup({
      climate_profiles: table('climate_profiles', 3),
      eski_tablo: table('eski_tablo', 1),
    });
    await t.service.refresh();

    delete t.tables.eski_tablo;
    await expect(t.service.refresh()).resolves.toEqual({ updated: [], removed: ['eski_tablo'] });
    expect(t.cache.getVersions()).toEqual({ climate_profiles: 3 });
  });

  it('manifest ile indirme arasında kaldırılan tabloyu atlar', async () => {
    const t = setup({ climate_profiles: table('climate_profiles', 3) });
    t.client.getTable.mockResolvedValueOnce(null);

    await expect(t.service.refresh()).resolves.toEqual({ updated: [], removed: [] });
    expect(t.cache.getVersions()).toEqual({});
  });

  it('çevrimdışıyken hata verir ama önbellekteki içerikle çalışmaya devam eder', async () => {
    const t = setup({ climate_profiles: table('climate_profiles', 3, [item('ege')]) });
    await t.service.refresh();

    t.client.getManifest.mockRejectedValueOnce(new SyncRequestError('network', 'bağlantı yok'));
    await expect(t.service.refresh()).rejects.toMatchObject({ kind: 'network' });

    expect(t.service.getItems('climate_profiles')).toEqual([item('ege')]);
  });

  it('bir tablo indirilemezse öncekiler kayıtlı kalır; sonraki kontrolde tamamlanır', async () => {
    const t = setup({
      climate_profiles: table('climate_profiles', 3),
      nectar_flows: table('nectar_flows', 1),
    });
    t.client.getTable
      .mockImplementationOnce(async (name: string) => t.tables[name] ?? null)
      .mockRejectedValueOnce(new SyncRequestError('network', 'koptu'));

    await expect(t.service.refresh()).rejects.toMatchObject({ kind: 'network' });
    expect(t.cache.getVersions()).toEqual({ climate_profiles: 3 });

    await expect(t.service.refresh()).resolves.toEqual({ updated: ['nectar_flows'], removed: [] });
  });

  it('aynı anda tek kontrol çalışır', async () => {
    const t = setup({ climate_profiles: table('climate_profiles', 3) });

    const [a, b] = await Promise.all([t.service.refresh(), t.service.refresh()]);

    expect(a).toBe(b);
    expect(t.client.getManifest).toHaveBeenCalledTimes(1);
    await t.service.refresh();
    expect(t.client.getManifest).toHaveBeenCalledTimes(2);
  });

  it('canlı sorgunun sonucunu öğelere çevirir', async () => {
    const t = setup({ climate_profiles: table('climate_profiles', 3, [item('ege')]) });
    await t.service.refresh();

    expect(t.service.toItems(await t.service.watch('climate_profiles'))).toEqual([item('ege')]);
    expect(t.service.toItems([])).toEqual([]);
  });
});
