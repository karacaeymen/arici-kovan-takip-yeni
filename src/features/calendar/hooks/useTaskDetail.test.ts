import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createCalendarTestService } from '@/test-utils/calendar-service-mock';
import { IDS } from '@/test-utils/domain-fixtures';

import { useTaskDetail } from './useTaskDetail';

type ChangeListener = (event: { tableName: string }) => void;
const mockListeners = new Set<ChangeListener>();
jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: (listener: ChangeListener) => {
    mockListeners.add(listener);
    return { remove: () => mockListeners.delete(listener) };
  },
}));
let mockCalendar: ReturnType<typeof createCalendarTestService>;
jest.mock('@/services/calendar', () => ({ getCalendarService: () => mockCalendar.service }));

const change = (action: () => void) =>
  act(async () => {
    action();
    mockListeners.forEach((listener) => listener({ tableName: 'tasks' }));
  });

describe('useTaskDetail', () => {
  beforeEach(() => {
    mockListeners.clear();
    mockCalendar = createCalendarTestService();
  });

  it('görevi yeriyle verir; tamamla, geri al, ertele, kapat canlı yansır', async () => {
    mockCalendar.addTask();
    const { result } = await renderHook(() => useTaskDetail(IDS.record));
    await waitFor(() =>
      expect(result.current.task).toMatchObject({ apiaryName: 'Yayla', hiveNumber: 7 }),
    );
    expect(result.current.climateProfileCode).toBe('karadeniz');
    expect(result.current.snoozeOptions[0]).toEqual({ days: 1, date: '2026-12-26' });

    await change(() => result.current.complete());
    await waitFor(() => expect(result.current.task?.status).toBe('done'));
    await change(() => result.current.reopen());
    await waitFor(() => expect(result.current.task?.status).toBe('pending'));
    await change(() => result.current.snooze(3));
    await waitFor(() => expect(result.current.task?.day).toBe('2026-12-28'));
    await change(() => result.current.dismiss());
    await waitFor(() => expect(result.current.task?.status).toBe('dismissed'));
    expect(result.current.failed).toBe(false);
  });

  it('görev yoksa null; işlem hatası `failed` olur', async () => {
    const { result } = await renderHook(() => useTaskDetail('yok'));
    await waitFor(() => expect(result.current.loaded).toBe(true));
    expect(result.current.task).toBeNull();
    expect(result.current.snoozeOptions).toEqual([]);

    await change(() => result.current.complete());
    expect(result.current.failed).toBe(true);
  });
});
