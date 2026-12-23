import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createRepositories } from '@/data/repositories';
import { createFixedClock } from '@/lib/clock';
import { createAuthServiceMock, TEST_USER } from '@/test-utils/auth-mock';
import { IDS } from '@/test-utils/domain-fixtures';
import { createTestDatabase } from '@/test-utils/test-database';

import {
  createHiveRelocationService,
  type HiveRelocationService,
} from '../services/HiveRelocationService';

import { useRelocation } from './useRelocation';

jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: () => ({ remove: () => undefined }),
}));

let mockService: HiveRelocationService;
jest.mock('../services', () => ({
  ...jest.requireActual('../services'),
  getHiveRelocationService: () => mockService,
}));
const mockAuth = createAuthServiceMock({ status: 'signedIn', user: TEST_USER });
jest.mock('@/services/auth', () =>
  jest.requireActual('@/test-utils/auth-mock').authModuleMock(() => mockAuth.service),
);

const HIVE2 = '0b6f2d3e-6f0a-4c1e-9d2b-1a2b3c4d5e08';

const apiary = (id: string, name: string) => ({
  id,
  businessId: IDS.business,
  name,
  climateProfileCode: null,
  latitude: null,
  longitude: null,
  locationSource: null,
  notes: null,
});

function setup() {
  const clock = createFixedClock('2026-12-23T09:00:00Z');
  const repos = createRepositories(createTestDatabase(), clock);
  repos.businesses.create({ id: IDS.business, ownerId: TEST_USER.id, name: 'Karaca Arıcılık' });
  repos.apiaries.create(apiary(IDS.apiary, 'Yayla'));
  repos.apiaries.create(apiary(IDS.apiary2, 'Ova'));
  for (const [id, number] of [
    [IDS.hive, 1],
    [HIVE2, 2],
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
  mockService = createHiveRelocationService({
    hives: repos.hives,
    apiaries: repos.apiaries,
    businesses: repos.businesses,
    relocations: repos.relocations,
    clock,
    createId: () => `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`,
  });
  return repos;
}

describe('useRelocation', () => {
  it('seçilen kovanları, şu anki arılığı ve hedefleri verir; taşır', async () => {
    const repos = setup();
    const ids = [IDS.hive, HIVE2];
    const { result } = await renderHook(() => useRelocation(ids));

    await waitFor(() => expect(result.current.loaded).toBe(true));
    expect(result.current.numbers).toEqual([1, 2]);
    expect(result.current.fromNames).toEqual(['Yayla']);
    expect(result.current.targets).toEqual([
      { id: IDS.apiary2, name: 'Ova', current: false },
      { id: IDS.apiary, name: 'Yayla', current: true },
    ]);

    let ok = true;
    await act(async () => {
      ok = result.current.submit();
    });
    expect(ok).toBe(false);
    expect(result.current.errors).toEqual({ target: 'required' });

    await act(async () => result.current.setTarget(IDS.apiary2));
    await act(async () => {
      ok = result.current.submit();
    });
    expect(ok).toBe(true);
    expect(repos.hives.listByApiary(IDS.apiary2).map((h) => h.number)).toEqual([1, 2]);
  });
});
