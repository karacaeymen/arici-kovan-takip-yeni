import { createRepositories } from '../../../data/repositories';
import { createFixedClock } from '../../../lib/clock';
import { IDS } from '../../../test-utils/domain-fixtures';
import { createTestDatabase } from '../../../test-utils/test-database';

import { createHiveRelocationService } from './HiveRelocationService';

jest.mock('expo-sqlite', () => ({ openDatabaseSync: jest.fn() }));

const T0 = '2026-12-23T09:00:00.000Z';
const HIVE2 = '0b6f2d3e-6f0a-4c1e-9d2b-1a2b3c4d5e08';

function setup() {
  const clock = createFixedClock(T0);
  const repos = createRepositories(createTestDatabase(), clock);
  let next = 0;
  const service = createHiveRelocationService({
    hives: repos.hives,
    apiaries: repos.apiaries,
    businesses: repos.businesses,
    relocations: repos.relocations,
    clock,
    createId: () => `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`,
  });
  const hive = (id: string, number: number, apiaryId: string) =>
    repos.hives.create({
      id,
      businessId: IDS.business,
      apiaryId,
      number,
      name: null,
      status: 'active',
      notes: null,
    });
  return { repos, service, hive };
}

describe('HiveRelocationService.relocate', () => {
  it('kovanları hedefe taşır ve her biri için taşıma kaydı yazar', () => {
    const { repos, service, hive } = setup();
    const hives = [hive(IDS.hive, 1, IDS.apiary), hive(HIVE2, 2, IDS.apiary)];

    const result = service.relocate(hives, IDS.apiary2, ' yaylaya ');

    expect(result).toEqual({ ok: true, moved: 2, skipped: 0 });
    expect(repos.hives.listByApiary(IDS.apiary2).map((h) => h.number)).toEqual([1, 2]);
    expect(repos.relocations.listByHive(IDS.hive)).toEqual([
      expect.objectContaining({
        fromApiaryId: IDS.apiary,
        toApiaryId: IDS.apiary2,
        movedAt: T0,
        notes: 'yaylaya',
      }),
    ]);
  });

  it('hedefte zaten olan kovanı atlar', () => {
    const { repos, service, hive } = setup();
    const hives = [hive(IDS.hive, 1, IDS.apiary), hive(HIVE2, 2, IDS.apiary2)];

    expect(service.relocate(hives, IDS.apiary2, '')).toEqual({ ok: true, moved: 1, skipped: 1 });
    expect(repos.relocations.listByHive(HIVE2)).toEqual([]);
  });

  it('hedef seçilmediyse ya da hepsi zaten hedefteyse taşımaz', () => {
    const { repos, service, hive } = setup();
    const hives = [hive(IDS.hive, 1, IDS.apiary)];

    expect(service.relocate(hives, null, '')).toEqual({
      ok: false,
      errors: { target: 'required' },
    });
    expect(service.relocate(hives, IDS.apiary, '')).toEqual({
      ok: false,
      errors: { target: 'same' },
    });
    expect(repos.relocations.listByHive(IDS.hive)).toEqual([]);
  });

  it('çok uzun notu reddeder', () => {
    const { service, hive } = setup();
    const result = service.relocate([hive(IDS.hive, 1, IDS.apiary)], IDS.apiary2, 'a'.repeat(2001));
    expect(result).toEqual({ ok: false, errors: { notes: 'too_long' } });
  });

  it('kovan bu arada silindiyse hiçbirini taşımaz ve hata verir', () => {
    const { repos, service, hive } = setup();
    const hives = [hive(IDS.hive, 1, IDS.apiary), hive(HIVE2, 2, IDS.apiary)];
    repos.hives.remove(HIVE2);

    expect(() => service.relocate(hives, IDS.apiary2, '')).toThrow();
    expect(repos.hives.getById(IDS.hive)?.apiaryId).toBe(IDS.apiary);
  });
});
