import { act, renderHook } from '@testing-library/react-native';

import { createRepositories } from '@/data/repositories';
import type { Hive } from '@/domain/entities/hive';
import { createFixedClock } from '@/lib/clock';
import { createApiary } from '@/test-utils/apiary-mock';
import { IDS } from '@/test-utils/domain-fixtures';
import { createTestDatabase } from '@/test-utils/test-database';

import { createHiveService, type HiveService } from '../services/HiveService';

import { useBulkHiveCreate } from './useBulkHiveCreate';

jest.mock('expo-sqlite', () => ({ openDatabaseSync: jest.fn() }));

let mockService: HiveService;
jest.mock('../services', () => ({
  ...jest.requireActual('../services/HiveService'),
  getHiveService: () => mockService,
}));

const APIARY = createApiary();

function setup(existing: number[] = []) {
  const clock = createFixedClock('2026-12-05T09:00:00Z');
  const repos = createRepositories(createTestDatabase(), clock);
  let next = 0;
  mockService = createHiveService({
    hives: repos.hives,
    apiaries: repos.apiaries,
    businesses: repos.businesses,
    clock,
    createId: () => `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`,
  });
  for (const number of existing) {
    mockService.create(APIARY, { number: String(number), name: '', notes: '' });
  }
  return repos;
}

describe('useBulkHiveCreate', () => {
  it('ilk numarayı önerir, aralık yazılınca kaç kovan ekleneceğini söyler', async () => {
    setup([1, 2]);
    const { result } = await renderHook(() => useBulkHiveCreate(APIARY));

    expect(result.current.values.from).toBe('3');
    expect(result.current.count).toBeNull();
    await act(async () => result.current.setTo('12'));
    expect(result.current.count).toBe(10);
  });

  it('aralıktaki kovanları ekler', async () => {
    const repos = setup();
    const { result } = await renderHook(() => useBulkHiveCreate(APIARY));

    await act(async () => result.current.setTo('4'));
    let saved: Hive[] | null = null;
    await act(async () => {
      saved = result.current.submit();
    });
    expect(saved).toHaveLength(4);
    expect(repos.hives.listByApiary(IDS.apiary).map((h) => h.number)).toEqual([1, 2, 3, 4]);
  });

  it('kullanılan numaraları hata olarak verir; değişince hatayı temizler', async () => {
    setup([2]);
    const { result } = await renderHook(() => useBulkHiveCreate(APIARY));

    await act(async () => result.current.setFrom('1'));
    await act(async () => result.current.setTo('3'));
    await act(async () => {
      expect(result.current.submit()).toBeNull();
    });
    expect(result.current.errors).toEqual({ range: 'taken', taken: [2] });

    await act(async () => result.current.setFrom('3'));
    expect(result.current.errors).toEqual({});
  });

  it('arılık yokken kaydetmez ve hazır değildir', async () => {
    setup();
    const { result } = await renderHook(() => useBulkHiveCreate(null));
    expect(result.current.ready).toBe(false);
    await act(async () => {
      expect(result.current.submit()).toBeNull();
    });
    expect(result.current.failed).toBe(true);
  });
});
