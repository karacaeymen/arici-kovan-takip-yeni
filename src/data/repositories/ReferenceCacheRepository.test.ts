import { referenceCache } from '../db/schema';
import { createTestDatabase } from '../../test-utils/test-database';

import { createReferenceCacheRepository } from './ReferenceCacheRepository';

const T0 = '2026-12-03T10:00:00.000Z';
const iklim = [
  { code: 'ic_anadolu', sortOrder: 1, data: { name: 'İç Anadolu' } },
  { code: 'ege', sortOrder: 2, data: { name: 'Ege', frostDays: 12 } },
];

describe('ReferenceCacheRepository', () => {
  it('başta boştur', () => {
    const repo = createReferenceCacheRepository(createTestDatabase());
    expect(repo.getVersions()).toEqual({});
    expect(repo.getItems('climate_profiles')).toEqual([]);
  });

  it('tabloyu sürümü ve içeriğiyle kaydeder, aynen geri okur', () => {
    const repo = createReferenceCacheRepository(createTestDatabase());

    repo.save('climate_profiles', 3, iklim, T0);
    repo.save('nectar_flows', 1, [], T0);

    expect(repo.getVersions()).toEqual({ climate_profiles: 3, nectar_flows: 1 });
    expect(repo.getItems('climate_profiles')).toEqual(iklim);
    expect(repo.getItems('nectar_flows')).toEqual([]);
  });

  it('yeni sürüm eskisinin yerine geçer', () => {
    const db = createTestDatabase();
    const repo = createReferenceCacheRepository(db);
    repo.save('climate_profiles', 3, iklim, T0);

    repo.save('climate_profiles', 4, [iklim[1]!], '2026-12-04T10:00:00.000Z');

    expect(repo.getVersions()).toEqual({ climate_profiles: 4 });
    expect(repo.getItems('climate_profiles')).toEqual([iklim[1]]);
    expect(db.select().from(referenceCache).all()).toHaveLength(1);
  });

  it('verilen tabloları siler; boş listede bir şey yapmaz', () => {
    const repo = createReferenceCacheRepository(createTestDatabase());
    repo.save('climate_profiles', 3, iklim, T0);
    repo.save('nectar_flows', 1, [], T0);

    repo.remove([]);
    repo.remove(['nectar_flows']);

    expect(repo.getVersions()).toEqual({ climate_profiles: 3 });
  });

  it('canlı sorgu tablonun satırını verir; parseItems öğelere çevirir', async () => {
    const repo = createReferenceCacheRepository(createTestDatabase());
    repo.save('climate_profiles', 3, iklim, T0);

    const rows = await repo.watch('climate_profiles');

    expect(rows).toHaveLength(1);
    expect(repo.parseItems(rows[0]!.items)).toEqual(iklim);
    expect(await repo.watch('olmayan')).toEqual([]);
  });
});
