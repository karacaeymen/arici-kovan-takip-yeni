import { IDS } from '../../test-utils/domain-fixtures';
import { describeSyncedRepository, setupRepository } from '../../test-utils/repository-contract';

import { createHiveRepository } from './HiveRepository';
import { createRelocationRepository } from './RelocationRepository';

describeSyncedRepository({
  tableName: 'relocations',
  create: createRelocationRepository,
  sample: {
    id: IDS.record,
    businessId: IDS.business,
    hiveId: IDS.hive,
    fromApiaryId: IDS.apiary,
    toApiaryId: IDS.apiary2,
    movedAt: '2026-06-01T05:00:00Z',
    notes: null,
  },
  changes: { notes: 'Kekik için yaylaya' },
});

describe('RelocationRepository', () => {
  it('kovanın taşıma geçmişini yeniden eskiye listeler', () => {
    const { repo } = setupRepository({ create: createRelocationRepository });
    const relocation = (id: string, movedAt: string) => ({
      id,
      businessId: IDS.business,
      hiveId: IDS.hive,
      fromApiaryId: IDS.apiary,
      toApiaryId: IDS.apiary2,
      movedAt,
      notes: null,
    });
    repo.create(relocation(IDS.record, '2026-04-01T05:00:00Z'));
    repo.create(relocation(IDS.session, '2026-07-01T05:00:00Z'));

    expect(repo.listByHive(IDS.hive).map((r) => r.id)).toEqual([IDS.session, IDS.record]);
  });
});

describe('RelocationRepository.relocate', () => {
  const HIVE2 = '0b6f2d3e-6f0a-4c1e-9d2b-1a2b3c4d5e08';
  const REL2 = '0b6f2d3e-6f0a-4c1e-9d2b-1a2b3c4d5e09';

  function setup() {
    const ctx = setupRepository({ create: createRelocationRepository });
    const hives = createHiveRepository(ctx.db, ctx.clock);
    const hive = (id: string, number: number) => ({
      id,
      businessId: IDS.business,
      apiaryId: IDS.apiary,
      number,
      name: null,
      status: 'active' as const,
      notes: null,
    });
    hives.create(hive(IDS.hive, 1));
    hives.create(hive(HIVE2, 2));
    return { ...ctx, hives };
  }

  const move = (id: string, hiveId: string) => ({
    id,
    businessId: IDS.business,
    hiveId,
    fromApiaryId: IDS.apiary,
    toApiaryId: IDS.apiary2,
    movedAt: '2026-06-01T05:00:00.000Z',
    notes: null,
  });

  it('kovanların arılığını değiştirir, taşıma kayıtlarını ekler ve hepsini kuyruğa alır', () => {
    const { repo, hives, outbox } = setup();

    const moved = repo.relocate([move(IDS.record, IDS.hive), move(REL2, HIVE2)]);

    expect(moved).toHaveLength(2);
    expect(hives.getById(IDS.hive)?.apiaryId).toBe(IDS.apiary2);
    expect(hives.getById(HIVE2)?.apiaryId).toBe(IDS.apiary2);
    expect(repo.listByHive(IDS.hive).map((r) => r.id)).toEqual([IDS.record]);
    // Kovanların kuyruktaki son hali yeni arılıktır; iki taşıma kaydı da kuyrukta.
    const queued = outbox.peek();
    expect(queued.filter((c) => c.table === 'hives').map((c) => c.row.apiaryId)).toEqual([
      IDS.apiary2,
      IDS.apiary2,
    ]);
    expect(queued.filter((c) => c.table === 'relocations')).toHaveLength(2);
  });

  it('kovanlardan biri yoksa hiçbirini taşımaz', () => {
    const { repo, hives, outbox } = setup();
    hives.remove(HIVE2);
    const before = outbox.peek();

    expect(() => repo.relocate([move(IDS.record, IDS.hive), move(REL2, HIVE2)])).toThrow();

    expect(hives.getById(IDS.hive)?.apiaryId).toBe(IDS.apiary);
    expect(repo.listByHive(IDS.hive)).toEqual([]);
    expect(outbox.peek()).toEqual(before);
  });

  it('kovan artık kaynak arılıkta değilse hiçbirini taşımaz', () => {
    const { repo, hives } = setup();
    hives.update(HIVE2, { apiaryId: IDS.apiary2 });

    expect(() => repo.relocate([move(IDS.record, IDS.hive), move(REL2, HIVE2)])).toThrow();
    expect(hives.getById(IDS.hive)?.apiaryId).toBe(IDS.apiary);
  });
});
