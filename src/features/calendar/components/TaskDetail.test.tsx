import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';
import { createAgendaTask, TASK_HIVE_TITLE } from '@/test-utils/task-mock';

import { SnoozeSheet } from './SnoozeSheet';
import { TaskActions } from './TaskActions';
import { TaskDetailCard } from './TaskDetailCard';

describe('TaskDetailCard', () => {
  it('başlık, gerekçe, gün, dönem, yer ve önceliği gösterir', async () => {
    await renderWithProviders(
      <TaskDetailCard
        task={createAgendaTask({ windowEndsOn: '2026-12-31', overdue: true, priority: 'high' })}
      />,
    );
    expect(screen.getByRole('header', { name: TASK_HIVE_TITLE })).toBeOnTheScreen();
    expect(
      screen.getByText('Son denetim 11.12.2026 tarihinde, 14 gün önce yapıldı.'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Günü geçti: 25.12.2026')).toBeOnTheScreen();
    for (const label of [
      'Görev günü: 25.12.2026',
      'Uygun dönem: 25.12.2026 – 31.12.2026',
      'Yer: Yayla · Kovan 7',
      'Öncelik: Yüksek',
    ]) {
      expect(screen.getByLabelText(label)).toBeOnTheScreen();
    }
  });

  it('boş alanları göstermez; ertelenen görevde yeni günü yazar', async () => {
    await renderWithProviders(
      <TaskDetailCard
        task={createAgendaTask({
          status: 'snoozed',
          snoozedUntil: '2026-12-28',
          day: '2026-12-28',
          priority: null,
          apiaryName: null,
          hiveNumber: null,
        })}
      />,
    );
    expect(screen.getByLabelText('Ertelendiği gün: 28.12.2026')).toBeOnTheScreen();
    expect(screen.queryByText('Uygun dönem')).toBeNull();
    expect(screen.queryByText('Yer')).toBeNull();
    expect(screen.queryByText('Öncelik')).toBeNull();
  });
});

describe('TaskActions', () => {
  const handlers = () => ({ onComplete: jest.fn(), onSnooze: jest.fn(), onUndo: jest.fn() });

  it('açık görevde tamamla ve ertele; hata yazılır', async () => {
    const actions = handlers();
    await renderWithProviders(<TaskActions status="snoozed" failed {...actions} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Kaydedilemedi. Tekrar dene.');
    await fireEvent.press(screen.getByRole('button', { name: 'Tamamlandı olarak işaretle' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Ertele' }));
    expect(actions.onComplete).toHaveBeenCalled();
    expect(actions.onSnooze).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Geri al' })).toBeNull();
  });

  it.each([
    ['done', 'Bu görev tamamlandı.'],
    ['dismissed', 'Bu öneri kapatıldı; takvimde görünmez.'],
  ] as const)('%s görevde durum ve "Geri al"', async (status, text) => {
    const actions = handlers();
    await renderWithProviders(<TaskActions status={status} failed={false} {...actions} />);
    expect(screen.getByText(text)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Geri al' }));
    expect(actions.onUndo).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Ertele' })).toBeNull();
  });
});

describe('SnoozeSheet', () => {
  it('seçenekleri yeni günleriyle gösterir', async () => {
    const onSelect = jest.fn();
    const options = [
      { days: 1, date: '2026-12-26' },
      { days: 7, date: '2027-01-01' },
    ];
    await renderWithProviders(
      <SnoozeSheet visible options={options} onSelect={onSelect} onClose={jest.fn()} />,
    );
    expect(screen.getByRole('button', { name: '1 gün, 26.12.2026' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: '1 hafta, 01.01.2027' }));
    expect(onSelect).toHaveBeenCalledWith(7);
  });
});
