import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createRepositories } from '@/data/repositories';
import { createFixedClock } from '@/lib/clock';
import { createAuthServiceMock, TEST_USER } from '@/test-utils/auth-mock';
import { IDS } from '@/test-utils/domain-fixtures';
import { createTestDatabase } from '@/test-utils/test-database';

import { createHarvestService, type HarvestService } from '../services/HarvestService';

import { useHarvestForm } from './useHarvestForm';

jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: () => ({ remove: () => undefined }),
}));
let mockService: HarvestService;
jest.mock('../services', () => ({
  ...jest.requireActual('../services/HarvestService'),
  getHarvestService: () => mockService,
}));
const mockAuth = createAuthServiceMock({ status: 'signedIn', user: TEST_USER });
jest.mock('@/services/auth', () =>
  jest.requireActual('@/test-utils/auth-mock').authModuleMock(() => mockAuth.service),
);

const HIVE2 = '0b6f2d3e-6f0a-4c1e-9d2b-1a2b3c4d5e08';

function setup() {
  const clock = createFixedClock('2026-08-20T09:00:00Z');
  const repos = createRepositories(createTestDatabase(), clock);
  repos.businesses.create({ id: IDS.business, ownerId: TEST_USER.id, name: 'Karaca Arıcılık' });
  for (const [id, number] of [
    [IDS.hive, 3],
    [HIVE2, 7],
  ] as const) {
    repos.hives.create({
      id,
      businessId: IDS.business,
      apiaryId: IDS.apiary,
      number,
      name: null,
      status: 'active',
      notes: null,
    });
  }
  repos.treatments.create({
    id: IDS.record,
    businessId: IDS.business,
    hiveId: HIVE2,
    productCode: 'amitraz',
    startedOn: '2026-08-01',
    endedOn: '2026-08-10',
    dose: null,
    withdrawalDays: 14,
    notes: null,
  });
  let next = 0;
  mockService = createHarvestService({
    harvests: repos.harvests,
    treatments: repos.treatments,
    hives: repos.hives,
    businesses: repos.businesses,
    clock,
    createId: () => `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`,
  });
  return repos;
}

describe('useHarvestForm', () => {
  it('seçilen kovanları yükler, tarihi bugünle başlatır; hatayı alan değişince siler', async () => {
    setup();
    const ids = [IDS.hive];
    const { result } = await renderHook(() => useHarvestForm(ids));
    await waitFor(() => expect(result.current.loaded).toBe(true));
    expect(result.current.numbers).toEqual([3]);
    expect(result.current.values.harvestedOn).toBe('20.08.2026');

    let ok = true;
    await act(async () => {
      ok = result.current.submit();
    });
    expect(ok).toBe(false);
    expect(result.current.errors).toEqual({ amount: 'required' });
    await act(async () => result.current.setWeightKg('10'));
    expect(result.current.errors).toEqual({});
  });

  it('çakışmada uyarıyı açar; vazgeçince kapatır, onaylanınca işaretleyip kaydeder', async () => {
    const repos = setup();
    const ids = [IDS.hive, HIVE2];
    const { result } = await renderHook(() => useHarvestForm(ids));
    await waitFor(() => expect(result.current.numbers).toEqual([3, 7]));
    await act(async () => result.current.setWeightKg('12,5'));

    let ok = true;
    await act(async () => {
      ok = result.current.submit();
    });
    expect(ok).toBe(false);
    expect(result.current.conflicts).toEqual([
      {
        hiveId: HIVE2,
        hiveNumber: 7,
        treatmentId: IDS.record,
        productCode: 'amitraz',
        safeOn: '2026-08-25',
      },
    ]);
    await act(async () => result.current.dismissConflicts());
    expect(result.current.conflicts).toBeNull();
    expect(repos.harvests.listByHive(HIVE2)).toEqual([]);

    await act(async () => {
      result.current.submit();
    });
    await act(async () => {
      ok = result.current.confirm();
    });
    expect(ok).toBe(true);
    expect(result.current.conflicts).toBeNull();
    expect(repos.harvests.listByHive(HIVE2)[0]).toMatchObject({
      weightKg: 12.5,
      withdrawalWarningAcknowledged: true,
    });
    expect(repos.harvests.listByHive(IDS.hive)[0]?.withdrawalWarningAcknowledged).toBe(false);
  });
});
