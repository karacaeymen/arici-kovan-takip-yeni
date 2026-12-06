import { act, renderHook } from '@testing-library/react-native';

import { createRepositories } from '@/data/repositories';
import { createFixedClock } from '@/lib/clock';
import { IDS } from '@/test-utils/domain-fixtures';
import { createHive } from '@/test-utils/hive-mock';
import { createTestDatabase } from '@/test-utils/test-database';

import { createQueenService, type QueenService } from '../services/QueenService';

import { useQueenForm } from './useQueenForm';

jest.mock('expo-sqlite', () => ({ openDatabaseSync: jest.fn() }));

let mockService: QueenService;
jest.mock('../services', () => ({ getQueenService: () => mockService }));

const HIVE = createHive();

function setup() {
  const clock = createFixedClock('2026-06-15T09:00:00Z');
  const repos = createRepositories(createTestDatabase(), clock);
  mockService = createQueenService({
    queens: repos.queens,
    hives: repos.hives,
    clock,
    createId: () => IDS.record,
  });
  return repos;
}

describe('useQueenForm', () => {
  it('kapalı başlar; açılınca boş form ve bugünün tarihi gelir', async () => {
    setup();
    const { result } = await renderHook(() => useQueenForm(HIVE));
    expect(result.current.open).toBe(false);

    await act(async () => result.current.setBirthYear('2020'));
    await act(async () => result.current.start());

    expect(result.current.open).toBe(true);
    expect(result.current.values).toMatchObject({ birthYear: '', introducedOn: '15.06.2026' });
  });

  it('hatalı alanı gösterir, alan değişince hatayı temizler; kaydedince form kapanır', async () => {
    const repos = setup();
    const { result } = await renderHook(() => useQueenForm(HIVE));
    await act(async () => result.current.start());

    await act(async () => result.current.setBirthYear('2030'));
    let saved = true;
    await act(async () => {
      saved = result.current.submit();
    });
    expect(saved).toBe(false);
    expect(result.current.errors).toEqual({ birthYear: 'future' });

    await act(async () => {
      result.current.setBirthYear('2025');
      result.current.setMarked(true);
      result.current.setOrigin('own_rearing');
      result.current.setNotes('sakin');
    });
    expect(result.current.errors).toEqual({});
    await act(async () => {
      saved = result.current.submit();
    });

    expect(saved).toBe(true);
    expect(result.current.open).toBe(false);
    expect(repos.queens.getCurrentForHive(IDS.hive)).toMatchObject({
      birthYear: 2025,
      isMarked: true,
      origin: 'own_rearing',
      introducedOn: '2026-06-15',
      notes: 'sakin',
    });
  });

  it('önceki kraliçenin bitiş nedenini ve veriliş tarihini kaydeder', async () => {
    const repos = setup();
    let next = 0;
    mockService = createQueenService({
      queens: repos.queens,
      hives: repos.hives,
      clock: createFixedClock('2026-06-15T09:00:00Z'),
      createId: () => `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`,
    });
    const { result } = await renderHook(() => useQueenForm(HIVE));
    await act(async () => result.current.start());
    await act(async () => result.current.setIntroducedOn('01.06.2026'));
    await act(async () => {
      result.current.submit();
    });

    await act(async () => result.current.start());
    await act(async () => {
      result.current.setPreviousEndReason('swarmed');
      result.current.setIntroducedOn('10.06.2026');
    });
    await act(async () => {
      result.current.submit();
    });

    expect(repos.queens.listByHive(IDS.hive).map((queen) => queen.endReason)).toEqual([
      null,
      'swarmed',
    ]);
  });

  it('kovan yüklenmediyse ya da kayıt patlarsa hata gösterir; vazgeç formu kapatır', async () => {
    setup();
    const { result, rerender } = await renderHook(
      ({ hive }: { hive: typeof HIVE | null }) => useQueenForm(hive),
      { initialProps: { hive: null } },
    );
    expect(result.current.ready).toBe(false);
    await act(async () => result.current.start());
    await act(async () => {
      result.current.submit();
    });
    expect(result.current.failed).toBe(true);

    await rerender({ hive: HIVE });
    jest.spyOn(mockService, 'add').mockImplementation(() => {
      throw new Error('disk dolu');
    });
    await act(async () => result.current.setNotes('x'));
    expect(result.current.failed).toBe(false);
    await act(async () => {
      result.current.submit();
    });
    expect(result.current.failed).toBe(true);
    expect(result.current.open).toBe(true);

    await act(async () => result.current.cancel());
    expect(result.current.open).toBe(false);
  });
});
