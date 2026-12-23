import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createRepositories, type Repositories } from '@/data/repositories';
import { createFixedClock } from '@/lib/clock';
import { createApiary } from '@/test-utils/apiary-mock';
import {
  dashboardHive as hive,
  dashboardInspection as inspection,
} from '@/test-utils/apiary-dashboard-mock';
import { IDS } from '@/test-utils/domain-fixtures';
import { createTestDatabase } from '@/test-utils/test-database';

import { type ApiaryStatsService, createApiaryStatsService } from '../services/ApiaryStatsService';

import { useApiaryAlerts } from './useApiaryAlerts';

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

describe('useApiaryAlerts', () => {
  beforeEach(() => mockListeners.clear());

  it('uyarı yoksa boş liste verir; denetim eklenince uyarı canlı belirir', async () => {
    const repos = setup();
    repos.hives.create(strip(hive(4)));
    repos.inspections.create(strip(inspection(4, '2026-12-15T09:00:00Z')));
    const { result } = await renderHook(() => useApiaryAlerts(IDS.apiary));

    await waitFor(() => expect(result.current.loaded).toBe(true));
    expect(result.current.alerts).toEqual([]);

    await act(async () => {
      repos.inspections.create({
        ...strip(inspection(4, '2026-12-19T09:00:00Z')),
        queenStatus: 'queenless',
      });
      notify('inspections');
    });
    await waitFor(() =>
      expect(result.current.alerts).toEqual([{ kind: 'queenless', hives: [{ number: 4 }] }]),
    );
  });
});
