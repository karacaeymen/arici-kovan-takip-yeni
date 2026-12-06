import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createRepositories } from '@/data/repositories';
import { createFixedClock } from '@/lib/clock';
import { IDS } from '@/test-utils/domain-fixtures';
import { createHive } from '@/test-utils/hive-mock';
import { createTestDatabase } from '@/test-utils/test-database';

import { createQueenService, type QueenService } from '../services/QueenService';

import { useQueenHistory } from './useQueenHistory';

// Gerçek `expo-sqlite` telefondadır; yalnızca "tablo değişti" bildirimi taklit edilir.
type ChangeListener = (event: { tableName: string }) => void;
const mockListeners = new Set<ChangeListener>();
jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: (listener: ChangeListener) => {
    mockListeners.add(listener);
    return { remove: () => mockListeners.delete(listener) };
  },
}));

let mockService: QueenService;
jest.mock('../services', () => ({ getQueenService: () => mockService }));

const HIVE = { id: IDS.hive, businessId: IDS.business };
const notify = (tableName: string) => mockListeners.forEach((listener) => listener({ tableName }));

function setup() {
  const clock = createFixedClock('2026-06-15T09:00:00Z');
  const repos = createRepositories(createTestDatabase(), clock);
  let next = 0;
  mockService = createQueenService({
    queens: repos.queens,
    hives: repos.hives,
    clock,
    createId: () => `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`,
  });
  const { id, businessId, apiaryId, number, name, status, notes } = createHive({ number: 12 });
  repos.hives.create({ id, businessId, apiaryId, number, name, status, notes });
  return repos;
}

const queenValues = (introducedOn: string, birthYear: string) => ({
  birthYear,
  isMarked: true,
  origin: 'purchased' as const,
  introducedOn,
  notes: '',
  previousEndReason: 'replaced' as const,
});

describe('useQueenHistory', () => {
  it('kovanı, şu anki kraliçeyi ve önceki kraliçeleri hesaplanmış bilgileriyle verir', async () => {
    setup();
    mockService.add(HIVE, queenValues('01.05.2024', '2023'));
    mockService.add(HIVE, queenValues('12.05.2026', '2025'));

    const { result } = await renderHook(() => useQueenHistory(IDS.hive));

    await waitFor(() => expect(result.current.loaded).toBe(true));
    expect(result.current.hive?.number).toBe(12);
    expect(result.current.current).toMatchObject({
      color: 'blue',
      yearLabel: '25',
      ageYears: 1,
      queen: { introducedOn: '2026-05-12', endedOn: null },
    });
    expect(result.current.past).toEqual([
      expect.objectContaining({
        color: 'red',
        queen: expect.objectContaining({ endedOn: '2026-05-12', endReason: 'replaced' }),
      }),
    ]);
    expect(result.current.thisYearColor).toBe('white');
  });

  it('kraliçe yoksa şu anki kraliçe boştur', async () => {
    setup();
    const { result } = await renderHook(() => useQueenHistory(IDS.hive));
    await waitFor(() => expect(result.current.loaded).toBe(true));
    expect(result.current.current).toBeNull();
    expect(result.current.past).toEqual([]);
  });

  it('kraliçeyi kapatınca alt sayfa kapanır ve kraliçe geçmişe geçer', async () => {
    setup();
    mockService.add(HIVE, queenValues('12.05.2026', '2025'));
    const { result } = await renderHook(() => useQueenHistory(IDS.hive));
    await waitFor(() => expect(result.current.current).not.toBeNull());

    await act(async () => result.current.openEndSheet());
    expect(result.current.endSheetVisible).toBe(true);
    await act(async () => {
      result.current.endCurrent('died');
      notify('queens');
    });

    await waitFor(() => expect(result.current.current).toBeNull());
    expect(result.current.endSheetVisible).toBe(false);
    expect(result.current.past[0]?.queen).toMatchObject({
      endedOn: '2026-06-15',
      endReason: 'died',
    });
  });

  it('kapatma başarısız olursa hata gösterir, alt sayfa açık kalır', async () => {
    setup();
    const { result } = await renderHook(() => useQueenHistory(IDS.hive));
    jest.spyOn(mockService, 'endCurrent').mockImplementation(() => {
      throw new Error('disk dolu');
    });

    await act(async () => result.current.openEndSheet());
    await act(async () => result.current.endCurrent('died'));

    expect(result.current.failed).toBe(true);
    expect(result.current.endSheetVisible).toBe(true);
  });
});
