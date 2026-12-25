import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';
import { createAgendaTask, TASK_HIVE_TITLE } from '@/test-utils/task-mock';

import { TaskListItem } from './TaskListItem';
import { taskReason, taskTitle } from './taskText';

const show = async (task: Parameters<typeof createAgendaTask>[0]) => {
  const onPress = jest.fn();
  await renderWithProviders(<TaskListItem task={createAgendaTask(task)} onPress={onPress} />);
  return onPress;
};

describe('TaskListItem', () => {
  it('başlığı çevirir, yerini yazar; basınca haber verir', async () => {
    const onPress = await show({});
    expect(screen.getByText(TASK_HIVE_TITLE)).toBeOnTheScreen();
    expect(screen.getByText('Yayla · Kovan 7')).toBeOnTheScreen();
    expect(screen.getByTestId('icon-clipboard-check-outline')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button'));
    expect(onPress).toHaveBeenCalled();
  });

  it('önemli ve günü geçmiş görevi yazıyla söyler', async () => {
    await show({ priority: 'high', overdue: true, dueOn: '2026-12-20' });
    expect(screen.getByText('Yayla · Kovan 7\nÖnemli · Günü geçti: 20.12.2026')).toBeOnTheScreen();
  });

  it('ertelenen ve tamamlanan durumu yazar', async () => {
    await show({ status: 'snoozed', snoozedUntil: '2026-12-28', apiaryName: null });
    expect(screen.getByText('Kovan 7\nErtelendi')).toBeOnTheScreen();
    await screen.unmount();
    await show({ status: 'done', priority: 'high' });
    expect(screen.getByText('Yayla · Kovan 7\nTamamlandı')).toBeOnTheScreen();
    expect(screen.getByTestId('icon-check-circle')).toBeOnTheScreen();
  });
});

describe('görev metni', () => {
  it('gerekçedeki tarih ve ondalık sayı Türkçe biçimdedir', () => {
    const reason = {
      key: 'calendar.rules.varroaHigh.measured',
      params: { measuredOn: '2026-12-11', rate: 4.2 },
    };
    const task = createAgendaTask();
    expect(taskReason({ message: { title: task.message!.title, reason } })).toMatch(
      /^11\.12\.2026 ölçümünde varroa %4,2 çıktı/,
    );
  });

  it('metni olmayan görevde başlık olduğu gibi yazılır, gerekçe yoktur', () => {
    expect(taskTitle({ message: null, title: 'Şurup hazırla' })).toBe('Şurup hazırla');
    expect(taskReason({ message: null })).toBeNull();
  });
});
