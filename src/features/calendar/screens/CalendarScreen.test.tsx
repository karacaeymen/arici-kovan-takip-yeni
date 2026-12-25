import { agendaPage, buildAgenda } from '@/domain/calendar/agenda';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';
import { createTask } from '@/test-utils/task-mock';

import { type CalendarTasksView, useCalendarTasks } from '../hooks/useCalendarTasks';

import { CalendarScreen } from './CalendarScreen';

const mockRouter = { push: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('../hooks/useCalendarTasks', () => ({ useCalendarTasks: jest.fn() }));

const TODAY = '2026-12-25';

function mockView(overrides: Partial<CalendarTasksView> = {}, tasks = [createTask()]) {
  const agenda = buildAgenda({ tasks, apiaries: [], hives: [] }, TODAY);
  const view: CalendarTasksView = {
    loaded: true,
    overdue: agenda.overdue,
    page: agendaPage(agenda, 'week', TODAY),
    showsToday: true,
    open: jest.fn(),
    step: jest.fn(),
    goToday: jest.fn(),
    ...overrides,
  };
  jest.mocked(useCalendarTasks).mockReturnValue(view);
  return { view, agenda };
}

describe('CalendarScreen', () => {
  beforeEach(() => jest.clearAllMocks());

  it('haftayı gösterir; göreve basınca detay, güne basınca gün açılır', async () => {
    const { view } = mockView();
    await renderWithProviders(<CalendarScreen />);
    expect(screen.queryByText(/Günü geçen/)).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: /denetim zamanı/ }));
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/tasks/[id]',
      params: { id: createTask().id },
    });
    await fireEvent.press(screen.getByRole('button', { name: /^21 Aralık/ }));
    expect(view.open).toHaveBeenCalledWith('day', '2026-12-21');
    await fireEvent.press(screen.getByRole('button', { name: 'Ay' }));
    expect(view.open).toHaveBeenCalledWith('month');
    await fireEvent.press(screen.getByRole('button', { name: 'Sonraki hafta' }));
    expect(view.step).toHaveBeenCalledWith(1);
  });

  it('günü geçen görevler her görünümde üstte durur', async () => {
    const { agenda } = mockView({}, [createTask({ dueOn: '2026-11-10' })]);
    mockView({ overdue: agenda.overdue, page: agendaPage(agenda, 'year', TODAY) }, []);
    await renderWithProviders(<CalendarScreen />);
    expect(screen.getByRole('header', { name: 'Günü geçen görevler (1)' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /Günü geçti: 10\.11\.2026/ })).toBeOnTheScreen();
  });

  it('ayda güne, yılda aya basınca ilgili görünüm açılır', async () => {
    const { agenda } = mockView();
    const month = mockView({ page: agendaPage(agenda, 'month', TODAY) }).view;
    await renderWithProviders(<CalendarScreen />);
    await fireEvent.press(screen.getByRole('button', { name: /^25 Aralık/ }));
    expect(month.open).toHaveBeenCalledWith('day', TODAY);
    await screen.unmount();

    const year = mockView({ page: agendaPage(agenda, 'year', TODAY) }).view;
    await renderWithProviders(<CalendarScreen />);
    await fireEvent.press(screen.getByRole('button', { name: /^Mart/ }));
    expect(year.open).toHaveBeenCalledWith('month', '2026-03-01');
  });

  it('görev olmayan günde boş durum; veri gelmeden boş ekran', async () => {
    const { agenda } = mockView({}, []);
    mockView({ page: agendaPage(agenda, 'day', TODAY) }, []);
    await renderWithProviders(<CalendarScreen />);
    expect(screen.getByText('Bu gün için görev yok')).toBeOnTheScreen();
    await screen.unmount();

    mockView({ loaded: false });
    await renderWithProviders(<CalendarScreen />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});
