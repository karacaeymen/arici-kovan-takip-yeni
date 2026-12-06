import { act, renderHook } from '@testing-library/react-native';

import { createRepositories } from '@/data/repositories';
import type { Hive } from '@/domain/entities/hive';
import { createFixedClock } from '@/lib/clock';
import { createApiary } from '@/test-utils/apiary-mock';
import { IDS } from '@/test-utils/domain-fixtures';
import { createTestDatabase } from '@/test-utils/test-database';

import { createHiveService, type HiveService } from '../services/HiveService';

import { useHiveForm } from './useHiveForm';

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

describe('useHiveForm', () => {
  it('arılık yüklenince sıradaki numarayı önerir', async () => {
    setup([1, 2, 5]);
    const { result, rerender } = await renderHook(
      ({ apiary }: { apiary: typeof APIARY | null }) => useHiveForm(apiary),
      { initialProps: { apiary: null } },
    );
    expect(result.current.values.number).toBe('');
    expect(result.current.ready).toBe(false);

    await rerender({ apiary: APIARY });
    expect(result.current.values.number).toBe('6');
    expect(result.current.ready).toBe(true);
  });

  it('kaydeder; kayıtlı numarada hata verir ve alan değişince hatayı temizler', async () => {
    const repos = setup([3]);
    const { result } = await renderHook(() => useHiveForm(APIARY));

    await act(async () => result.current.setNumber('3'));
    await act(async () => {
      expect(result.current.submit()).toBeNull();
    });
    expect(result.current.errors).toEqual({ number: 'taken' });

    await act(async () => result.current.setNumber('4'));
    expect(result.current.errors).toEqual({});
    await act(async () => result.current.setName('Ana kovan'));
    let saved: Hive | null = null;
    await act(async () => {
      saved = result.current.submit();
    });
    expect(saved).toMatchObject({ number: 4, name: 'Ana kovan', apiaryId: IDS.apiary });
    expect(repos.hives.listByApiary(IDS.apiary).map((h) => h.number)).toEqual([3, 4]);
  });

  it('arılık yokken kaydetmez', async () => {
    setup();
    const { result } = await renderHook(() => useHiveForm(null));
    await act(async () => {
      expect(result.current.submit()).toBeNull();
    });
    expect(result.current.failed).toBe(true);
  });

  it('beklenmedik hatada kaydetmez, failed olur', async () => {
    setup();
    jest.spyOn(mockService, 'create').mockImplementation(() => {
      throw new Error('disk');
    });
    const { result } = await renderHook(() => useHiveForm(APIARY));
    await act(async () => {
      expect(result.current.submit()).toBeNull();
    });
    expect(result.current.failed).toBe(true);
  });
});
