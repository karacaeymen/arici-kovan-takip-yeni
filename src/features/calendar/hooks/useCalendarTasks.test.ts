import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createAuthServiceMock, TEST_USER } from '@/test-utils/auth-mock';
import { createCalendarTestService } from '@/test-utils/calendar-service-mock';
import { IDS } from '@/test-utils/domain-fixtures';

import { useCalendarTasks } from './useCalendarTasks';

type ChangeListener = (event: { tableName: string }) => void;
const mockListeners = new Set<ChangeListener>();
jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: (listener: ChangeListener) => {
    mockListeners.add(listener);
    return { remove: () => mockListeners.delete(listener) };
  },
}));
// Ekran hep odakta: gerçek `useFocusEffect` gibi yalnızca geri çağrı değişince yeniden çalışır.
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return { useFocusEffect: (effect: () => void) => useEffect(effect, [effect]) };
});
let mockCalendar: ReturnType<typeof createCalendarTestService>;
jest.mock('@/services/calendar', () => ({ getCalendarService: () => mockCalendar.service }));
const mockAuth = createAuthServiceMock({ status: 'signedIn', user: TEST_USER });
jest.mock('@/services/auth', () =>
  jest.requireActual('@/test-utils/auth-mock').authModuleMock(() => mockAuth.service),
);

async function setup() {
  const { result, unmount } = await renderHook(() => useCalendarTasks());
  await waitFor(() => expect(mockCalendar.materializeBusiness).toHaveBeenCalled());
  await waitFor(() => expect(result.current.loaded).toBe(true));
  return { result, unmount };
}

describe('useCalendarTasks', () => {
  beforeEach(() => {
    mockListeners.clear();
    mockCalendar = createCalendarTestService();
  });

  it('bu haftayı ve gecikenleri verir; görevler açılışta bir kez üretilir, yeni görev canlı gelir', async () => {
    mockCalendar.addTask({ dueOn: '2026-12-10' });
    const { result } = await setup();

    await waitFor(() => expect(result.current.overdue).toHaveLength(1));
    expect(result.current.overdue[0]).toMatchObject({ apiaryName: 'Yayla', hiveNumber: 7 });
    expect(result.current.page).toMatchObject({ view: 'week' });
    expect(result.current.showsToday).toBe(true);

    await act(async () => {
      mockCalendar.addTask({ id: IDS.session, dedupKey: 'ikinci', dueOn: '2026-12-11' });
      mockListeners.forEach((listener) => listener({ tableName: 'tasks' }));
    });
    await waitFor(() => expect(result.current.overdue).toHaveLength(2));
    expect(mockCalendar.materializeBusiness.mock.calls).toEqual([[IDS.business]]);
  });

  it('dönemler arasında gezer, güne iner ve bugüne döner', async () => {
    const { result } = await setup();

    await act(async () => result.current.open('month'));
    await act(async () => result.current.step(1));
    expect(result.current.page).toMatchObject({ view: 'month', month: '2027-01-01' });
    expect(result.current.showsToday).toBe(false);

    await act(async () => result.current.open('day', '2027-01-05'));
    expect(result.current.page).toMatchObject({ view: 'day', day: { date: '2027-01-05' } });

    await act(async () => result.current.goToday());
    expect(result.current.page).toMatchObject({ day: { date: '2026-12-25', isToday: true } });
  });

  it('uygulama ertesi gün öne gelince takvim yeni güne geçer; ekran kapanınca dinlemez', async () => {
    const { result, unmount } = await setup();
    await act(async () => result.current.open('day'));

    await act(async () => {
      mockCalendar.clock.advance(24 * 60 * 60 * 1000);
      mockCalendar.triggers.forEach((trigger) => trigger());
    });
    expect(result.current.page).toMatchObject({ day: { date: '2026-12-26', isToday: true } });

    await unmount();
    expect(mockCalendar.triggers.size).toBe(0);
  });
});
