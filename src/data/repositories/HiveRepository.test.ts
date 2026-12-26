import { IDS } from '../../test-utils/domain-fixtures';
import { describeSyncedRepository, setupRepository } from '../../test-utils/repository-contract';

import { createHiveRepository } from './HiveRepository';
import { createOutboxRepository } from './OutboxRepository';

describeSyncedRepository({
  tableName: 'hives',
  create: createHiveRepository,
  sample: {
    id: IDS.record,
    businessId: IDS.business,
    apiaryId: IDS.apiary,
    number: 7,
    name: null,
    status: 'active' as const,
    notes: null,
  },
  changes: { status: 'dead' as const, notes: 'Kışı çıkaramadı' },
});

describe('HiveRepository', () => {
  const hive = (id: string, apiaryId: string, number: number) => ({
    id,
    businessId: IDS.business,
    apiaryId,
    number,
    name: null,
    status: 'active' as const,
    notes: null,
  });

  it('arılıktaki kovanları numaraya göre listeler', async () => {
    const { repo } = setupRepository({ create: createHiveRepository });
    repo.create(hive(IDS.hive, IDS.apiary, 12));
    repo.create(hive(IDS.record, IDS.apiary, 3));
    repo.create(hive(IDS.session, IDS.apiary2, 1));

    expect(repo.listByApiary(IDS.apiary).map((h) => h.number)).toEqual([3, 12]);
    expect((await repo.watchByBusiness(IDS.business)).map((h) => h.number)).toEqual([1, 3, 12]);
  });

  it('etkin kovanları sayar: silinen ve etkin olmayan kovanlar sayılmaz', () => {
    const { repo } = setupRepository({ create: createHiveRepository });
    expect(repo.countActive()).toBe(0);
    repo.create(hive(IDS.hive, IDS.apiary, 1));
    repo.create(hive(IDS.record, IDS.apiary, 2));
    repo.create(hive(IDS.session, IDS.apiary2, 3));
    repo.update(IDS.record, { status: 'dead' });
    repo.remove(IDS.session);

    expect(repo.countActive()).toBe(1);
  });

  it('başka arılığa taşınan kovan yeni arılığın listesinde görünür', () => {
    const { repo } = setupRepository({ create: createHiveRepository });
    repo.create(hive(IDS.hive, IDS.apiary, 5));
    repo.update(IDS.hive, { apiaryId: IDS.apiary2 });

    expect(repo.listByApiary(IDS.apiary)).toEqual([]);
    expect(repo.listByApiary(IDS.apiary2).map((h) => h.id)).toEqual([IDS.hive]);
  });

  it("toplu eklemede hepsini tek transaction'da ekler ve her birini kuyruğa alır", () => {
    const { db, repo } = setupRepository({ create: createHiveRepository });
    const outbox = createOutboxRepository(db);
    const listener = jest.fn();
    const unsubscribe = outbox.onLocalChange(listener);

    const created = repo.createMany([
      hive(IDS.hive, IDS.apiary, 1),
      hive(IDS.record, IDS.apiary, 2),
    ]);
    unsubscribe();

    expect(created.map((h) => h.number)).toEqual([1, 2]);
    expect(created[0]?.createdAt).toBe(created[1]?.createdAt);
    expect(repo.listByApiary(IDS.apiary)).toHaveLength(2);
    expect(outbox.count()).toBe(2);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('toplu eklemede biri başarısız olursa hiçbiri eklenmez', () => {
    const { db, repo } = setupRepository({ create: createHiveRepository });
    repo.create(hive(IDS.hive, IDS.apiary, 1));

    // Aynı kimlik ikinci kez eklenemez: transaction geri alınır.
    expect(() =>
      repo.createMany([hive(IDS.record, IDS.apiary, 2), hive(IDS.hive, IDS.apiary, 3)]),
    ).toThrow();
    expect(repo.listByApiary(IDS.apiary).map((h) => h.number)).toEqual([1]);
    expect(createOutboxRepository(db).count()).toBe(1);
  });

  it('boş listeyle bir şey yapmaz', () => {
    const { repo } = setupRepository({ create: createHiveRepository });
    expect(repo.createMany([])).toEqual([]);
  });

  it('toplu güncellemede hepsini tek seferde değiştirir ve kuyruğa alır', () => {
    const { db, repo } = setupRepository({ create: createHiveRepository });
    repo.createMany([hive(IDS.hive, IDS.apiary, 1), hive(IDS.record, IDS.apiary, 2)]);
    const outbox = createOutboxRepository(db);
    const before = outbox.count();
    const listener = jest.fn();
    const unsubscribe = outbox.onLocalChange(listener);

    const updated = repo.updateMany([IDS.hive, IDS.record], { status: 'dead' });
    unsubscribe();

    expect(updated.map((h) => h.status)).toEqual(['dead', 'dead']);
    expect(repo.listByApiary(IDS.apiary).map((h) => h.status)).toEqual(['dead', 'dead']);
    expect(updated[0]?.updatedAt).not.toBe(updated[0]?.createdAt);
    expect(outbox.count()).toBe(before);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('toplu güncellemede kayıtlardan biri yoksa hiçbirini değiştirmez', () => {
    const { repo } = setupRepository({ create: createHiveRepository });
    repo.create(hive(IDS.hive, IDS.apiary, 1));

    expect(() => repo.updateMany([IDS.hive, IDS.record], { status: 'sold' })).toThrow();
    expect(repo.getById(IDS.hive)?.status).toBe('active');
  });
});
