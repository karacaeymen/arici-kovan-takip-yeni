import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';
import { createAgendaTask, TASK_HIVE_TITLE } from '@/test-utils/task-mock';

import { useTodayTasks } from '../hooks/useTodayTasks';

import { HomeScreen } from './HomeScreen';

const mockRouter = { push: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('../hooks/useTodayTasks', () => ({ useTodayTasks: jest.fn() }));
const mockUseTodayTasks = jest.mocked(useTodayTasks);

describe('HomeScreen', () => {
  beforeEach(() => mockUseTodayTasks.mockReturnValue({ loaded: true, tasks: [] }));

  it('uygulama adını gösterir', async () => {
    await renderWithProviders(<HomeScreen />);
    expect(screen.getByText('Arıcı Kovan Takip')).toBeOnTheScreen();
  });

  it('"QR okut" tarayıcıyı açar', async () => {
    await renderWithProviders(<HomeScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'QR okut' }));
    expect(mockRouter.push).toHaveBeenCalledWith('/scanner');
  });

  it('bugünün görevine basınca detayı, fazlasında takvimi açar', async () => {
    const tasks = Array.from({ length: 5 }, (_, index) => createAgendaTask({ id: `g-${index}` }));
    mockUseTodayTasks.mockReturnValue({ loaded: true, tasks });
    await renderWithProviders(<HomeScreen />);
    await fireEvent.press(screen.getAllByText(TASK_HIVE_TITLE)[0]!);
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/tasks/[id]',
      params: { id: 'g-0' },
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Takvimde hepsini gör (5)' }));
    expect(mockRouter.push).toHaveBeenCalledWith('/calendar');
  });

  it('görevler okunmadan kart görünmez', async () => {
    mockUseTodayTasks.mockReturnValue({ loaded: false, tasks: [] });
    await renderWithProviders(<HomeScreen />);
    expect(screen.queryByText('Bugünün görevleri')).toBeNull();
  });
});
