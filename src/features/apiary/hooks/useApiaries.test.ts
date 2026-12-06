import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createRepositories } from '@/data/repositories';
import { createFixedClock } from '@/lib/clock';
import { createAuthServiceMock, TEST_USER } from '@/test-utils/auth-mock';
import { IDS } from '@/test-utils/domain-fixtures';
import { createTestDatabase } from '@/test-utils/test-database';

import {
  type ApiaryService,
  createApiaryService,
  EMPTY_APIARY_FORM,
} from '../services/ApiaryService';

import { useApiaries, useApiary, useApiaryHiveCount } from './useApiaries';

// Gerçek `expo-sqlite` telefondadır; yalnızca "tablo değişti" bildirimi taklit edilir.
type ChangeListener = (event: { tableName: string }) => void;
const mockListeners = new Set<ChangeListener>();
jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: (listener: ChangeListener) => {
    mockListeners.add(listener);
    return { remove: () => mockListeners.delete(listener) };
  },
}));
const notifyApiaries = () =>
  mockListeners.forEach((listener) => listener({ tableName: 'apiaries' }));

let mockService: ApiaryService;
jest.mock('../services', () => ({
  ...jest.requireActual('../services/ApiaryService'),
  getApiaryService: () => mockService,
}));
const mockAuth = createAuthServiceMock({ status: 'signedIn', user: TEST_USER });
jest.mock('@/services/auth', () =>
  jest.requireActual('@/test-utils/auth-mock').authModuleMock(() => mockAuth.service),
);

function setup({ withBusiness = true } = {}) {
  const clock = createFixedClock('2026-12-03T10:00:00Z');
  const repos = createRepositories(createTestDatabase(), clock);
  if (withBusiness) {
    repos.businesses.create({ id: IDS.business, ownerId: TEST_USER.id, name: 'Karaca Arıcılık' });
  }
  const ids = [IDS.apiary, IDS.apiary2];
  mockService = createApiaryService({
    apiaries: repos.apiaries,
    businesses: repos.businesses,
    hives: repos.hives,
    clock,
    createId: () => ids.shift() ?? IDS.record,
  });
  return repos;
}

describe('useApiaries', () => {
  beforeEach(() => mockListeners.clear());

  it('kullanıcının işletmesindeki arılıkları ada göre verir ve canlı yenilenir', async () => {
    setup();
    mockService.create(IDS.business, { ...EMPTY_APIARY_FORM, name: 'Ova' });
    const { result } = await renderHook(() => useApiaries());

    await waitFor(() => expect(result.current.loaded).toBe(true));
    expect(result.current.businessId).toBe(IDS.business);
    expect(result.current.apiaries.map((a) => a.name)).toEqual(['Ova']);

    await act(async () => {
      mockService.create(IDS.business, { ...EMPTY_APIARY_FORM, name: 'Dağ' });
      notifyApiaries();
    });
    await waitFor(() => expect(result.current.apiaries.map((a) => a.name)).toEqual(['Dağ', 'Ova']));
  });

  it('işletme yoksa liste boştur', async () => {
    setup({ withBusiness: false });
    const { result } = await renderHook(() => useApiaries());

    await waitFor(() => expect(result.current.loaded).toBe(true));
    expect(result.current.businessId).toBeNull();
    expect(result.current.apiaries).toEqual([]);
  });
});

describe('useApiary', () => {
  beforeEach(() => mockListeners.clear());

  it('arılığı verir; silinince null olur', async () => {
    const repos = setup();
    mockService.create(IDS.business, { ...EMPTY_APIARY_FORM, name: 'Yayla' });
    const { result } = await renderHook(() => useApiary(IDS.apiary));

    await waitFor(() => expect(result.current.apiary?.name).toBe('Yayla'));

    await act(async () => {
      repos.apiaries.remove(IDS.apiary);
      notifyApiaries();
    });
    await waitFor(() => expect(result.current.apiary).toBeNull());
    expect(result.current.loaded).toBe(true);
  });
});

describe('useApiaryHiveCount', () => {
  beforeEach(() => mockListeners.clear());

  it('arılıktaki kovanları sayar ve canlı yenilenir', async () => {
    const repos = setup();
    const hive = (id: string, apiaryId: string, number: number) => ({
      id,
      businessId: IDS.business,
      apiaryId,
      number,
      name: null,
      status: 'active' as const,
      notes: null,
    });
    repos.hives.create(hive(IDS.hive, IDS.apiary, 1));
    repos.hives.create(hive(IDS.record, IDS.apiary2, 2));
    const { result } = await renderHook(() => useApiaryHiveCount(IDS.apiary));

    await waitFor(() => expect(result.current.loaded).toBe(true));
    expect(result.current.count).toBe(1);

    await act(async () => {
      repos.hives.create(hive(IDS.session, IDS.apiary, 3));
      mockListeners.forEach((listener) => listener({ tableName: 'hives' }));
    });
    await waitFor(() => expect(result.current.count).toBe(2));
  });
});
