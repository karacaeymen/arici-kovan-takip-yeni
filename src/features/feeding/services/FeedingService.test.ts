import { createRepositories } from '../../../data/repositories';
import { createFixedClock } from '../../../lib/clock';
import { IDS } from '../../../test-utils/domain-fixtures';
import { createTestDatabase } from '../../../test-utils/test-database';

import { createFeedingService, type FeedingFormValues } from './FeedingService';

jest.mock('expo-sqlite', () => ({ openDatabaseSync: jest.fn() }));

const T0 = '2026-12-23T09:00:00.000Z';
const HIVE2 = '0b6f2d3e-6f0a-4c1e-9d2b-1a2b3c4d5e08';
const HIVES = [
  { id: IDS.hive, businessId: IDS.business },
  { id: HIVE2, businessId: IDS.business },
];

function setup() {
  const clock = createFixedClock(T0);
  const repos = createRepositories(createTestDatabase(), clock);
  let next = 0;
  const service = createFeedingService({
    feedings: repos.feedings,
    hives: repos.hives,
    businesses: repos.businesses,
    clock,
    createId: () => `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`,
  });
  return { repos, service };
}

const values = (overrides: Partial<FeedingFormValues> = {}): FeedingFormValues => ({
  feedType: 'sugar_syrup',
  amount: '1,5',
  unit: 'l',
  fedOn: '23.12.2026',
  notes: '',
  ...overrides,
});

describe('FeedingService.emptyForm', () => {
  it('bugünün tarihiyle ve litreyle başlar', () => {
    const { service } = setup();
    expect(service.emptyForm()).toEqual({
      feedType: null,
      amount: '',
      unit: 'l',
      fedOn: '23.12.2026',
      notes: '',
    });
    expect(service.unitFor('fondant')).toBe('kg');
  });
});

describe('FeedingService.record', () => {
  it('her kovana bir kayıt yazar; virgüllü miktarı ve tarihi çevirir', () => {
    const { repos, service } = setup();

    const result = service.record(HIVES, values({ fedOn: '20.12.2026', notes: ' kış ' }));

    expect(result.ok).toBe(true);
    for (const hiveId of [IDS.hive, HIVE2]) {
      expect(repos.feedings.listByHive(hiveId)).toEqual([
        expect.objectContaining({
          hiveId,
          businessId: IDS.business,
          fedOn: '2026-12-20',
          feedType: 'sugar_syrup',
          amount: 1.5,
          unit: 'l',
          notes: 'kış',
          createdAt: T0,
        }),
      ]);
    }
  });

  it('eksik ve hatalı alanları bildirir, hiçbir kayıt yazmaz', () => {
    const { repos, service } = setup();
    expect(
      service.record(HIVES, values({ feedType: null, amount: '', fedOn: '31.02.2026' })),
    ).toEqual({
      ok: false,
      errors: { feedType: 'required', amount: 'required', fedOn: 'invalid' },
    });
    expect(service.record(HIVES, values({ amount: '1,555', fedOn: '24.12.2026' }))).toEqual({
      ok: false,
      errors: { amount: 'invalid', fedOn: 'future' },
    });
    expect(service.record(HIVES, values({ notes: 'a'.repeat(2001) }))).toEqual({
      ok: false,
      errors: { notes: 'too_long' },
    });
    expect(service.record([], values())).toEqual({ ok: false, errors: { form: 'no_hives' } });
    expect(repos.feedings.listByHive(IDS.hive)).toEqual([]);
  });
});

describe('FeedingService.total', () => {
  it('kovan sayısı × miktar toplamını verir; miktar yoksa `null`', () => {
    const { service } = setup();
    expect(service.total(12, values({ amount: '1,5' }))).toEqual({
      hiveCount: 12,
      amountPerHive: 1.5,
      unit: 'l',
      total: 18,
    });
    expect(service.total(12, values({ amount: '' }))).toBeNull();
    expect(service.total(0, values())).toBeNull();
  });
});
