import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';
import { createAgendaTask } from '@/test-utils/task-mock';

import { TodayTasksCard } from './TodayTasksCard';

const show = async (count: number) => {
  const handlers = { onOpenTask: jest.fn(), onOpenCalendar: jest.fn() };
  const tasks = Array.from({ length: count }, (_, index) =>
    createAgendaTask({ id: `gorev-${index}`, message: null, title: `Görev ${index}` }),
  );
  await renderWithProviders(<TodayTasksCard tasks={tasks} {...handlers} />);
  return handlers;
};

describe('TodayTasksCard', () => {
  it('görevleri gösterir, basınca açar', async () => {
    const { onOpenTask } = await show(2);
    expect(screen.getByRole('header', { name: 'Bugünün görevleri' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Görev 1'));
    expect(onOpenTask).toHaveBeenCalledWith('gorev-1');
    expect(screen.queryByText(/Takvimde/)).toBeNull();
  });

  it('fazlası takvime yönlendirir', async () => {
    const { onOpenCalendar } = await show(5);
    expect(screen.queryByText('Görev 4')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Takvimde hepsini gör (5)' }));
    expect(onOpenCalendar).toHaveBeenCalled();
  });

  it('görev yoksa kısa metin', async () => {
    await show(0);
    expect(screen.getByText('Bugün için bekleyen görev yok.')).toBeOnTheScreen();
  });
});
