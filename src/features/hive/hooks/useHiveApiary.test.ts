import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createRepositories } from '@/data/repositories';
import { createFixedClock } from '@/lib/clock';
import { createApiary } from '@/test-utils/apiary-mock';
import { IDS } from '@/test-utils/domain-fixtures';
import { createTestDatabase } from '@/test-utils/test-database';

import { createHiveService, type HiveService } from '../services/HiveService';

import { useHiveApiary } from './useHiveApiary';

// Gerçek `expo-sqlite` telefondadır; yalnızca "tablo değişti" bildirimi taklit edilir.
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
  ...jest.requireActual('../services/HiveService'),
  getHiveService: () => mockService,
}));

describe('useHiveApiary', () => {
  it('arılığı verir; silinince null olur', async () => {
    const clock = createFixedClock('2026-12-05T09:00:00Z');
    const repos = createRepositories(createTestDatabase(), clock);
    mockService = createHiveService({
      hives: repos.hives,
      apiaries: repos.apiaries,
      businesses: repos.businesses,
      clock,
      createId: () => IDS.hive,
    });
    const { id, businessId, name } = createApiary();
    repos.apiaries.create({
      id,
      businessId,
      name,
      climateProfileCode: null,
      latitude: null,
      longitude: null,
      locationSource: null,
      notes: null,
    });

    const { result } = await renderHook(() => useHiveApiary(IDS.apiary));
    await waitFor(() => expect(result.current.apiary?.name).toBe(name));

    await act(async () => {
      repos.apiaries.remove(IDS.apiary);
      mockListeners.forEach((listener) => listener({ tableName: 'apiaries' }));
    });
    await waitFor(() => expect(result.current.apiary).toBeNull());
    expect(result.current.loaded).toBe(true);
  });
});
