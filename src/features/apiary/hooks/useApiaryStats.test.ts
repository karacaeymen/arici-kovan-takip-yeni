import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createRepositories, type Repositories } from '@/data/repositories';
import { createFixedClock } from '@/lib/clock';
import { createApiary } from '@/test-utils/apiary-mock';
import {
  dashboardHarvest as harvest,
  dashboardHive as hive,
  dashboardInspection as inspection,
} from '@/test-utils/apiary-dashboard-mock';
import { IDS } from '@/test-utils/domain-fixtures';
import { createTestDatabase } from '@/test-utils/test-database';

import { type ApiaryStatsService, createApiaryStatsService } from '../services/ApiaryStatsService';

import { useApiaryStats } from './useApiaryStats';

type ChangeListener = (event: { tableName: string }) => void;
const mockListeners = new Set<ChangeListener>();
jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: (listener: ChangeListener) => {
    mockListeners.add(listener);
    return { remove: () => mockListeners.delete(listener) };
  },
}));
const notify = (tableName: string) => mockListeners.forEach((listener) => listener({ tableName }));

let mockService: ApiaryStatsService;
jest.mock('../services', () => ({ getApiaryStatsService: () => mockService }));

const strip = <T extends { createdAt: string; updatedAt: string; deletedAt: string | null }>({
  createdAt: _c,
  updatedAt: _u,
  deletedAt: _d,
  ...rest
}: T) => rest;

function setup(): Repositories {
  const clock = createFixedClock('2026-12-20T10:00:00Z');
  const repos = createRepositories(createTestDatabase(), clock);
  repos.apiaries.create(strip(createApiary()));
  mockService = createApiaryStatsService({ ...repos, clock });
  return repos;
}

describe('useApiaryStats', () => {
  beforeEach(() => mockListeners.clear());

  it('arılığın sayılarını verir ve kayıt eklenince canlı yenilenir', async () => {
    const repos = setup();
    repos.hives.create(strip(hive(1)));
    repos.hives.create(strip(hive(2)));
    repos.inspections.create(strip(inspection(1, '2026-12-15T09:00:00Z')));
    const { result } = await renderHook(() => useApiaryStats(IDS.apiary));

    await waitFor(() => expect(result.current.loaded).toBe(true));
    await waitFor(() => expect(result.current.stats.inspectedRecently).toBe(1));
    expect(result.current.stats).toMatchObject({
      totalHives: 2,
      activeHives: 2,
      notInspectedRecently: 1,
      seasonHoneyKg: 0,
    });

    await act(async () => {
      repos.harvests.create(strip(harvest(2, '2026-08-01', 11.5)));
      notify('harvests');
    });
    await waitFor(() => expect(result.current.stats.seasonHoneyKg).toBe(11.5));
  });
});
