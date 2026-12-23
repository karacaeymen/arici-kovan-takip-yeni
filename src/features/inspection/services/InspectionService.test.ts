import { createRepositories } from '../../../data/repositories';
import { createFixedClock } from '../../../lib/clock';
import { IDS } from '../../../test-utils/domain-fixtures';
import { createTestDatabase } from '../../../test-utils/test-database';

import {
  createInspectionService,
  EMPTY_INSPECTION_FORM,
  type InspectionFormValues,
} from './InspectionService';

jest.mock('expo-sqlite', () => ({ openDatabaseSync: jest.fn() }));

const T0 = '2026-12-23T09:00:00.000Z';
const HIVE = { id: IDS.hive, businessId: IDS.business };

function setup() {
  const clock = createFixedClock(T0);
  const repos = createRepositories(createTestDatabase(), clock);
  let next = 0;
  const service = createInspectionService({
    inspections: repos.inspections,
    hives: repos.hives,
    clock,
    createId: () => `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`,
  });
  return { repos, service };
}

const values = (overrides: Partial<InspectionFormValues> = {}): InspectionFormValues => ({
  ...EMPTY_INSPECTION_FORM,
  ...overrides,
});

describe('InspectionService.create', () => {
  it('denetimi şu anki zamanla, çerçeve ve kraliçe bilgisiyle kaydeder', () => {
    const { repos, service } = setup();

    const result = service.create(
      HIVE,
      values({ beeFrames: 8, broodFrames: 5, honeyFrames: 2, queenStatus: 'eggs_seen' }),
    );

    expect(result.ok).toBe(true);
    expect(repos.inspections.listByHive(IDS.hive)).toEqual([
      expect.objectContaining({
        hiveId: IDS.hive,
        sessionId: null,
        inspectedAt: T0,
        beeFrames: 8,
        broodFrames: 5,
        honeyFrames: 2,
        queenStatus: 'eggs_seen',
        varroaMethod: null,
        varroaMiteCount: null,
        notes: null,
      }),
    ]);
  });

  it('yıkama yönteminde akar ve örnek sayısını kaydeder', () => {
    const { repos, service } = setup();
    const result = service.create(
      HIVE,
      values({ varroaMethod: 'alcohol_wash', varroaMiteCount: ' 6 ', varroaSampleSize: '300' }),
    );
    expect(result.ok).toBe(true);
    expect(repos.inspections.listByHive(IDS.hive)[0]).toMatchObject({
      varroaMiteCount: 6,
      varroaSampleSize: 300,
    });
  });

  it('yapışkan tablada örnek sayısını yok sayar; yöntem yoksa sayımı yok sayar', () => {
    const { repos, service } = setup();
    service.create(
      HIVE,
      values({ varroaMethod: 'sticky_board', varroaMiteCount: '14', varroaSampleSize: '300' }),
    );
    service.create(HIVE, values({ notes: 'sakin', varroaMiteCount: '9' }));
    const saved = repos.inspections.listByHive(IDS.hive);
    const first = saved.find((i) => i.varroaMethod === 'sticky_board');
    const second = saved.find((i) => i.varroaMethod === null);
    expect(first).toMatchObject({ varroaMiteCount: 14, varroaSampleSize: null });
    expect(second).toMatchObject({ varroaMiteCount: null, notes: 'sakin' });
  });

  it('eksik ve hatalı sayımı, uzun notu ve boş formu reddeder', () => {
    const { repos, service } = setup();
    expect(service.create(HIVE, values({ varroaMethod: 'sugar_roll' }))).toEqual({
      ok: false,
      errors: { varroaMiteCount: 'required', varroaSampleSize: 'required' },
    });
    expect(
      service.create(
        HIVE,
        values({ varroaMethod: 'sugar_roll', varroaMiteCount: '3,5', varroaSampleSize: '0' }),
      ),
    ).toEqual({ ok: false, errors: { varroaMiteCount: 'invalid', varroaSampleSize: 'invalid' } });
    expect(service.create(HIVE, values({ notes: 'a'.repeat(2001) }))).toEqual({
      ok: false,
      errors: { notes: 'too_long' },
    });
    expect(service.create(HIVE, values())).toEqual({ ok: false, errors: { form: 'empty' } });
    expect(repos.inspections.listByHive(IDS.hive)).toEqual([]);
  });
});

describe('InspectionService.varroaSummary', () => {
  it('örnekli yöntemde oranı ve düzeyi verir', () => {
    const { service } = setup();
    expect(
      service.varroaSummary(
        values({ varroaMethod: 'alcohol_wash', varroaMiteCount: '9', varroaSampleSize: '300' }),
      ),
    ).toEqual({ ratePercent: 3, level: 'high' });
  });

  it('yapışkan tablada ya da eksik sayımda oran yok', () => {
    const { service } = setup();
    expect(
      service.varroaSummary(values({ varroaMethod: 'sticky_board', varroaMiteCount: '9' })),
    ).toBeNull();
    expect(service.varroaSummary(values({ varroaMethod: 'sugar_roll' }))).toBeNull();
  });
});
