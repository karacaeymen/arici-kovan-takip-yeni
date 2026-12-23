import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createRepositories } from '@/data/repositories';
import { createFixedClock } from '@/lib/clock';
import { IDS } from '@/test-utils/domain-fixtures';
import { createHive } from '@/test-utils/hive-mock';
import { createFeeding, createInspection, createQueen } from '@/test-utils/hive-timeline-mock';
import { createTestDatabase } from '@/test-utils/test-database';

import {
  createHiveTimelineService,
  type HiveTimelineService,
} from '../services/HiveTimelineService';

import { useHiveTimeline } from './useHiveTimeline';

// Gerçek `expo-sqlite` telefondadır; yalnızca "tablo değişti" bildirimi taklit edilir.
type ChangeListener = (event: { tableName: string }) => void;
const mockListeners = new Set<ChangeListener>();
jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: (listener: ChangeListener) => {
    mockListeners.add(listener);
    return { remove: () => mockListeners.delete(listener) };
  },
}));

let mockService: HiveTimelineService;
jest.mock('../services', () => ({ getHiveTimelineService: () => mockService }));

const notify = (tableName: string) => mockListeners.forEach((listener) => listener({ tableName }));
function strip<T extends { createdAt: string; updatedAt: string; deletedAt: string | null }>(
  record: T,
): Omit<T, 'createdAt' | 'updatedAt' | 'deletedAt'> {
  const { createdAt, updatedAt, deletedAt, ...rest } = record;
  void createdAt;
  void updatedAt;
  void deletedAt;
  return rest;
}

function setup() {
  const clock = createFixedClock('2026-06-15T09:00:00Z');
  const repos = createRepositories(createTestDatabase(), clock);
  mockService = createHiveTimelineService({ ...repos, clock });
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
  repos.hives.create(strip(createHive({ number: 12 })));
  return repos;
}

describe('useHiveTimeline', () => {
  it('kovanı, arılık adını, özeti ve sıralı olayları verir; yeni kayıt canlı gelir', async () => {
    const repos = setup();
    repos.queens.create(strip(createQueen({ id: '00000000-0000-4000-8000-000000000001' })));
    repos.inspections.create(
      strip(createInspection({ id: '00000000-0000-4000-8000-000000000002' })),
    );

    const { result } = await renderHook(() => useHiveTimeline(IDS.hive));

    await waitFor(() => expect(result.current.loaded).toBe(true));
    expect(result.current.hive?.number).toBe(12);
    expect(result.current.apiaryName).toBe('Yayla');
    expect(result.current.overview.queen).toMatchObject({ color: 'blue', ageYears: 1 });
    expect(result.current.overview.lastInspection?.date).toBe('2026-06-01');
    expect(result.current.events.map((event) => event.kind)).toEqual([
      'inspection',
      'queenIntroduced',
    ]);

    await act(async () => {
      repos.feedings.create(
        strip(createFeeding({ id: '00000000-0000-4000-8000-000000000003', fedOn: '2026-06-14' })),
      );
      notify('feedings');
    });
    await waitFor(() => expect(result.current.events[0]?.kind).toBe('feeding'));
  });

  it('kovan yoksa boş döner', async () => {
    setup();
    const { result } = await renderHook(() => useHiveTimeline('yok'));
    await waitFor(() => expect(result.current.loaded).toBe(true));
    expect(result.current.hive).toBeNull();
    expect(result.current.apiaryName).toBeNull();
    expect(result.current.events).toEqual([]);
  });
});
