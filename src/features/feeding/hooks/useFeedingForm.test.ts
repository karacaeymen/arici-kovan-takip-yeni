import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createRepositories } from '@/data/repositories';
import { createFixedClock } from '@/lib/clock';
import { createAuthServiceMock, TEST_USER } from '@/test-utils/auth-mock';
import { IDS } from '@/test-utils/domain-fixtures';
import { createTestDatabase } from '@/test-utils/test-database';

import { createFeedingService, type FeedingService } from '../services/FeedingService';

import { useFeedingForm } from './useFeedingForm';

jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: () => ({ remove: () => undefined }),
}));

let mockService: FeedingService;
jest.mock('../services', () => ({
  ...jest.requireActual('../services'),
  getFeedingService: () => mockService,
}));
const mockAuth = createAuthServiceMock({ status: 'signedIn', user: TEST_USER });
jest.mock('@/services/auth', () =>
  jest.requireActual('@/test-utils/auth-mock').authModuleMock(() => mockAuth.service),
);
const HIVE2 = '0b6f2d3e-6f0a-4c1e-9d2b-1a2b3c4d5e08';
const HIVE3 = '0b6f2d3e-6f0a-4c1e-9d2b-1a2b3c4d5e09';

function setup() {
  const clock = createFixedClock('2026-12-23T09:00:00Z');
  const repos = createRepositories(createTestDatabase(), clock);
  repos.businesses.create({ id: IDS.business, ownerId: TEST_USER.id, name: 'Karaca Arıcılık' });
  repos.apiaries.create({
    id: IDS.apiary,
    businessId: IDS.business,
    name: 'Yayla',
    climateProfileCode: null,
    latitude: null,
    longitude: null,
    locationSource: null,
    notes: null,
  });
  for (const [id, number] of [
    [IDS.hive, 1],
    [HIVE2, 2],
    [HIVE3, 3],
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
  let next = 0;
  mockService = createFeedingService({
    feedings: repos.feedings,
    hives: repos.hives,
    businesses: repos.businesses,
    clock,
    createId: () => `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`,
  });
  return repos;
}

describe('useFeedingForm', () => {
  it('seçilen kovanları verir, birimi besine göre önerir, toplamı hesaplar ve kaydeder', async () => {
    const repos = setup();
    const ids = [HIVE3, IDS.hive];
    const { result } = await renderHook(() => useFeedingForm(ids));

    await waitFor(() => expect(result.current.loaded).toBe(true));
    expect(result.current.numbers).toEqual([1, 3]);
    expect(result.current.values.fedOn).toBe('23.12.2026');
    expect(result.current.total).toBeNull();

    let ok = true;
    await act(async () => {
      ok = result.current.submit();
    });
    expect(ok).toBe(false);
    expect(result.current.errors).toEqual({ feedType: 'required', amount: 'required' });

    await act(async () => result.current.setFeedType('fondant'));
    await act(async () => result.current.change({ amount: '0,5' }));
    expect(result.current.values.unit).toBe('kg');
    expect(result.current.errors).toEqual({});
    expect(result.current.total).toEqual({
      hiveCount: 2,
      amountPerHive: 0.5,
      unit: 'kg',
      total: 1,
    });

    await act(async () => {
      ok = result.current.submit();
    });
    expect(ok).toBe(true);
    expect(repos.feedings.listByHive(IDS.hive)).toHaveLength(1);
    expect(repos.feedings.listByHive(HIVE3)).toHaveLength(1);
    expect(repos.feedings.listByHive(HIVE2)).toHaveLength(0);
  });

  it('beklenmedik hatada `failed` olur', async () => {
    setup();
    const { result } = await renderHook(() => useFeedingForm([IDS.hive]));
    await waitFor(() => expect(result.current.loaded).toBe(true));
    jest.spyOn(mockService, 'record').mockImplementation(() => {
      throw new Error('disk dolu');
    });
    let ok = true;
    await act(async () => {
      ok = result.current.submit();
    });
    expect(ok).toBe(false);
    expect(result.current.failed).toBe(true);
  });
});
