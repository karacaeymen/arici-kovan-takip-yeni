import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createAuthServiceMock, TEST_USER } from '@/test-utils/auth-mock';
import { createCalendarTestService } from '@/test-utils/calendar-service-mock';
import { IDS } from '@/test-utils/domain-fixtures';

import { useTodayTasks } from './useTodayTasks';

jest.mock('expo-sqlite', () => ({ addDatabaseChangeListener: () => ({ remove: jest.fn() }) }));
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

describe('useTodayTasks', () => {
  it('bugünkü ve günü geçmiş görevleri verir, üretimi başlatır; gün dönünce yenilenir', async () => {
    mockCalendar = createCalendarTestService();
    mockCalendar.addTask({ dueOn: '2026-12-20' });
    mockCalendar.addTask({ id: IDS.session, dedupKey: 'yarin', dueOn: '2026-12-26' });
    const { result } = await renderHook(() => useTodayTasks());

    await waitFor(() => expect(result.current.tasks.map((task) => task.id)).toEqual([IDS.record]));
    expect(result.current.loaded).toBe(true);
    expect(mockCalendar.materializeBusiness.mock.calls).toEqual([[IDS.business]]);

    await act(async () => {
      mockCalendar.clock.advance(24 * 60 * 60 * 1000);
      mockCalendar.triggers.forEach((trigger) => trigger());
    });
    expect(result.current.tasks.map((task) => task.id)).toEqual([IDS.record, IDS.session]);
  });
});
