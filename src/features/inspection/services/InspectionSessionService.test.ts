import type { Hive } from '../../../domain/entities/hive';
import type { Inspection } from '../../../domain/entities/inspection';
import { createFixedClock } from '../../../lib/clock';
import { IDS } from '../../../test-utils/domain-fixtures';
import { createHive } from '../../../test-utils/hive-mock';

import { createInspectionSessionService } from './InspectionSessionService';
import { createInspectionSessionStore, createMemorySessionStorage } from './inspectionSessionStore';

const T0 = '2026-12-23T09:00:00.000Z';
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const HIVES: Hive[] = [1, 2, 3].map((number) => createHive({ id: id(number), number }));

function setup(hives: Hive[] = HIVES, storage = createMemorySessionStorage()) {
  const inspections = new Map<string, Inspection>();
  const store = createInspectionSessionStore(storage);
  const service = createInspectionSessionService({
    store,
    hives: {
      listByApiary: (apiaryId) => hives.filter((hive) => hive.apiaryId === apiaryId),
      getById: (hiveId) => hives.find((hive) => hive.id === hiveId),
    },
    inspections: { getById: (inspectionId) => inspections.get(inspectionId) },
    createId: () => IDS.session,
    clock: createFixedClock(T0),
  });
  return { service, store, storage, inspections };
}

const current = (service: ReturnType<typeof setup>['service']) =>
  service.getActive()?.currentHiveId;

describe('InspectionSessionService', () => {
  it('arılığın aktif kovanlarıyla oturum açar, ilk kovandan başlar', () => {
    const dead = createHive({ id: id(9), number: 9, status: 'dead' });
    const { service } = setup([...HIVES, dead]);

    const result = service.start(IDS.apiary);

    expect(result.ok).toBe(true);
    expect(service.getActive()).toMatchObject({
      id: IDS.session,
      businessId: IDS.business,
      apiaryId: IDS.apiary,
      hiveIds: [id(1), id(2), id(3)],
      currentHiveId: id(1),
      results: {},
      startedAt: T0,
      finishedAt: null,
    });
  });

  it('aktif kovanı olmayan arılıkta oturum açılmaz', () => {
    const { service } = setup([]);
    expect(service.start(IDS.apiary)).toEqual({ ok: false, error: 'no_hives' });
    expect(service.getActive()).toBeNull();
  });

  it('denetim kaydedilince sıradaki kovana geçer; atlanan kovan da işaretlenir', () => {
    const { service } = setup();
    service.start(IDS.apiary);

    service.recordInspection(id(1), id(101));
    expect(current(service)).toBe(id(2));
    service.skip();
    expect(current(service)).toBe(id(3));

    const session = service.getActive()!;
    expect(session.results).toEqual({
      [id(1)]: { status: 'inspected', inspectionId: id(101) },
      [id(2)]: { status: 'skipped' },
    });
    expect(service.progress(session)).toEqual({
      total: 3,
      done: 2,
      inspected: 1,
      skipped: 1,
      position: 3,
    });
  });

  it('sondan sonra başa dönüp bekleyen kovanı bulur; hepsi bitince yerinde kalır', () => {
    const { service } = setup();
    service.start(IDS.apiary);
    service.goTo(id(3));

    service.skip();
    expect(current(service)).toBe(id(1));
    service.recordInspection(id(1), id(101));
    service.recordInspection(id(2), id(102));
    expect(current(service)).toBe(id(2));
  });

  it('ileri ve geri uçlarda durur', () => {
    const { service } = setup();
    service.start(IDS.apiary);

    service.previous();
    expect(current(service)).toBe(id(1));
    service.next();
    service.next();
    service.next();
    expect(current(service)).toBe(id(3));
  });

  it('QR ile oturumdaki kovana geçer; başka kovan için hata verir', () => {
    const { service } = setup();
    expect(service.goTo(id(2))).toEqual({ ok: false, error: 'no_session' });
    service.start(IDS.apiary);

    expect(service.goTo(id(2))).toEqual({ ok: true });
    expect(current(service)).toBe(id(2));
    expect(service.goTo(id(99))).toEqual({ ok: false, error: 'not_in_session' });
    expect(current(service)).toBe(id(2));
  });

  it('uygulama yeniden açılınca kaldığı kovandan sürer', () => {
    const first = setup();
    first.service.start(IDS.apiary);
    first.service.recordInspection(id(1), id(101));

    const reopened = setup(HIVES, first.storage);

    expect(current(reopened.service)).toBe(id(2));
    expect(reopened.service.start(IDS.apiary)).toMatchObject({
      ok: true,
      session: { currentHiveId: id(2) },
    });
  });

  it('başka arılıkta açılan oturum öncekinin yerine geçer', () => {
    const other = createHive({ id: id(7), number: 7, apiaryId: IDS.apiary2 });
    const { service } = setup([...HIVES, other]);
    service.start(IDS.apiary);

    service.start(IDS.apiary2);

    expect(service.getActive()).toMatchObject({ apiaryId: IDS.apiary2, hiveIds: [id(7)] });
  });

  it('özet her kovanı sonucuyla verir; bitirilince oturum silinir', () => {
    const { service, inspections } = setup();
    service.start(IDS.apiary);
    const inspection = { id: id(101), hiveId: id(1) } as Inspection;
    inspections.set(inspection.id, inspection);
    service.recordInspection(id(1), id(101));
    service.skip();
    service.finish();

    const session = service.getActive()!;
    expect(session.finishedAt).toBe(T0);
    expect(service.summary(session).map((row) => [row.hive.number, row.status])).toEqual([
      [1, 'inspected'],
      [2, 'skipped'],
      [3, 'pending'],
    ]);
    expect(service.summary(session)[0]).toMatchObject({ inspection });

    service.close();
    expect(service.getActive()).toBeNull();
  });

  it('bitmiş oturumun arılığında yeniden başlamak yeni oturum açar', () => {
    const { service } = setup();
    service.start(IDS.apiary);
    service.recordInspection(id(1), id(101));
    service.finish();

    service.start(IDS.apiary);

    expect(service.getActive()).toMatchObject({ results: {}, finishedAt: null });
  });

  it('bozuk kayıt okunamazsa oturum yok sayılır', () => {
    const storage = createMemorySessionStorage();
    storage.setItemSync('inspection-session/v1', '{bozuk');
    expect(setup(HIVES, storage).service.getActive()).toBeNull();
  });

  it('değişiklikler aboneye bildirilir', () => {
    const { service } = setup();
    const listener = jest.fn();
    const unsubscribe = service.subscribe(listener);

    service.start(IDS.apiary);
    service.next();
    unsubscribe();
    service.next();

    expect(listener).toHaveBeenCalledTimes(2);
  });
});
