import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';
import { createAgendaTask, TASK_HIVE_TITLE } from '@/test-utils/task-mock';

import { type ContentFeedbackView, useContentFeedback } from '../hooks/useContentFeedback';
import { type TaskDetailView, useTaskDetail } from '../hooks/useTaskDetail';

import { taskDetailTitle, TaskDetailScreen } from './TaskDetailScreen';

jest.mock('../hooks/useTaskDetail', () => ({ useTaskDetail: jest.fn() }));
jest.mock('../hooks/useContentFeedback', () => ({ useContentFeedback: jest.fn() }));

function mockView(overrides: Partial<TaskDetailView> = {}) {
  const view: TaskDetailView = {
    loaded: true,
    task: createAgendaTask(),
    climateProfileCode: 'karadeniz',
    snoozeOptions: [{ days: 3, date: '2026-12-28' }],
    failed: false,
    complete: jest.fn(),
    reopen: jest.fn(),
    snooze: jest.fn(),
    dismiss: jest.fn(),
    ...overrides,
  };
  const feedback: ContentFeedbackView = {
    submitting: false,
    result: null,
    failed: false,
    commentMaxLength: 500,
    submit: jest.fn(async () => 'sent' as const),
    reset: jest.fn(),
  };
  jest.mocked(useTaskDetail).mockReturnValue(view);
  jest.mocked(useContentFeedback).mockReturnValue(feedback);
  return { view, feedback };
}

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const show = () => renderWithProviders(<TaskDetailScreen id="gorev" />);

describe('TaskDetailScreen', () => {
  it('görevi gösterir; tamamla, ertele ve kapat servise iner', async () => {
    const { view } = mockView();
    await show();
    expect(taskDetailTitle()).toBe('Görev');
    expect(useTaskDetail).toHaveBeenCalledWith('gorev');
    expect(screen.getByText(TASK_HIVE_TITLE)).toBeOnTheScreen();

    await press('Tamamlandı olarak işaretle');
    expect(view.complete).toHaveBeenCalled();
    await press('Öneriyi kapat');
    expect(view.dismiss).toHaveBeenCalled();
    await press('Ertele');
    await press('3 gün, 28.12.2026');
    expect(view.snooze).toHaveBeenCalledWith(3);
    expect(screen.queryByText('Ne zamana ertelensin?')).toBeNull();
  });

  it('geri bildirim kural kimliği, iklim profili ve önerilen günle gider; panel temiz açılır', async () => {
    const { feedback } = mockView();
    await show();
    await press('Bu öneri bölgemde farklı');
    expect(feedback.reset).toHaveBeenCalledTimes(1);
    expect(screen.getByText(`Öneri: ${TASK_HIVE_TITLE}`)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('radio', { name: 'Çok geç' }));
    await press('Gönder');
    expect(feedback.submit).toHaveBeenCalledWith(
      { type: 'rule', ruleId: 'inspection-due' },
      expect.objectContaining({ reason: 'too_late' }),
      { climateProfileCode: 'karadeniz', suggestedOn: '2026-12-25' },
    );
  });

  it('tamamlanan görevde geri al; kapatma düğmesi yoktur', async () => {
    const { view } = mockView({
      task: createAgendaTask({ status: 'done', completedAt: '2026-12-25T09:00:00.000Z' }),
    });
    await show();
    expect(screen.queryByRole('button', { name: 'Öneriyi kapat' })).toBeNull();
    await press('Geri al');
    expect(view.reopen).toHaveBeenCalled();
  });

  it('elle eklenen görevde öneri düğmeleri yoktur', async () => {
    mockView({
      task: createAgendaTask({ source: 'manual', ruleId: null, message: null, title: 'Şurup al' }),
    });
    await show();
    expect(screen.getByText('Şurup al')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Öneriyi kapat' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Bu öneri bölgemde farklı' })).toBeNull();
  });

  it('görev bulunamazsa mesaj; yüklenirken boş', async () => {
    mockView({ task: null });
    await show();
    expect(screen.getByText('Görev bulunamadı')).toBeOnTheScreen();
    await screen.unmount();
    mockView({ loaded: false, task: null });
    await show();
    expect(screen.queryByText('Görev bulunamadı')).toBeNull();
  });
});
