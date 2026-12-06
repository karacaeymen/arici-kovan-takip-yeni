import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createRepositories } from '@/data/repositories';
import { createFixedClock } from '@/lib/clock';
import { createAuthServiceMock, TEST_USER } from '@/test-utils/auth-mock';
import { IDS } from '@/test-utils/domain-fixtures';
import { createTestDatabase } from '@/test-utils/test-database';

import { createHiveService, type HiveService } from '../services/HiveService';

import { useHiveList } from './useHiveList';

type ChangeListener = (event: { tableName: string }) => void;
const mockListeners = new Set<ChangeListener>();
jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: (listener: ChangeListener) => {
    mockListeners.add(listener);
    return { remove: () => mockListeners.delete(listener) };
  },
}));

let mockService: HiveService;
jest.mock('../services', () => ({
  ...jest.requireActual('../services'),
  getHiveService: () => mockService,
}));
const mockAuth = createAuthServiceMock({ status: 'signedIn', user: TEST_USER });
jest.mock('@/services/auth', () =>
  jest.requireActual('@/test-utils/auth-mock').authModuleMock(() => mockAuth.service),
);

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
  const clock = createFixedClock('2026-12-06T09:00:00Z');
  const repos = createRepositories(createTestDatabase(), clock);
  repos.businesses.create({ id: IDS.business, ownerId: TEST_USER.id, name: 'Karaca Arıcılık' });
  repos.apiaries.create(apiary(IDS.apiary, 'Yayla'));
  repos.apiaries.create(apiary(IDS.apiary2, 'Ova'));
  let next = 0;
  mockService = createHiveService({
    hives: repos.hives,
    apiaries: repos.apiaries,
    businesses: repos.businesses,
    clock,
    createId: () => `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`,
  });
  mockService.createRange({ id: IDS.apiary, businessId: IDS.business }, { from: '1', to: '3' });
  mockService.create(
    { id: IDS.apiary2, businessId: IDS.business },
    { number: '12', name: 'Sarı', notes: '' },
  );
  return repos;
}

describe('useHiveList', () => {
  beforeEach(() => mockListeners.clear());

  it('arılığın aktif kovanlarını verir; arılık adını başlık için döner', async () => {
    setup();
    const { result } = await renderHook(() => useHiveList(IDS.apiary));

    await waitFor(() => expect(result.current.loaded).toBe(true));
    expect(result.current.apiaryName).toBe('Yayla');
    expect(result.current.items.map((i) => i.hive.number)).toEqual([1, 2, 3]);
    expect(result.current.items[0]?.apiaryName).toBeNull();
    expect(result.current.total).toBe(3);
  });

  it('arılık verilmezse işletmenin tüm kovanları, kartta arılık adıyla', async () => {
    setup();
    const { result } = await renderHook(() => useHiveList(null));

    await waitFor(() => expect(result.current.items).toHaveLength(4));
    expect(result.current.items[3]).toMatchObject({ apiaryName: 'Ova', hive: { number: 12 } });
  });

  it('arama ve durum filtresini uygular; sayılar filtreden öncedir; canlı yenilenir', async () => {
    const repos = setup();
    const { result } = await renderHook(() => useHiveList(null));
    await waitFor(() => expect(result.current.loaded).toBe(true));

    await act(async () => result.current.setQuery('sar'));
    expect(result.current.items.map((i) => i.hive.number)).toEqual([12]);

    const first = repos.hives.listByApiary(IDS.apiary)[0];
    await act(async () => {
      mockService.setStatus([first!.id], 'dead');
      mockListeners.forEach((listener) => listener({ tableName: 'hives' }));
    });
    await act(async () => result.current.setQuery(''));
    await waitFor(() => expect(result.current.statusCounts.dead).toBe(1));
    expect(result.current.items.map((i) => i.hive.number)).toEqual([2, 3, 12]);

    await act(async () => result.current.setStatus('dead'));
    expect(result.current.items.map((i) => i.hive.number)).toEqual([1]);
  });
});
