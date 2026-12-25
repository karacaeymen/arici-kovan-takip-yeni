import { t } from '../../../i18n';
import { formatCalendarDate } from '../../../lib/format';
import type { IconName } from '../Button/Button';
import { ListItem, type ListItemProps } from '../ListItem/ListItem';

import { taskPlace, type TaskSummary, taskTitle } from './taskText';

// Görev satırı (TODO.md T4.7): Takvim sekmesi ve Ana Sayfa'daki bugünün görevleri. Başlığın
// altında yeri ve durumu (önemli, günü geçti, ertelendi, tamamlandı) yazıyla durur; ikon görevin
// konusunu gösterir. Basınca görev detayı açılır.

const KIND_ICONS: Record<string, IconName> = {
  inspection: 'clipboard-check-outline',
  treatment: 'medical-bag',
  feeding: 'cup-water',
  harvest: 'beehive-outline',
  queen: 'crown-outline',
  swarm: 'bee',
  wintering: 'snowflake',
};

function stateText(task: TaskSummary): string | null {
  if (task.status === 'done') return t('calendar.task.done');
  const parts = [
    task.priority === 'high' && t('calendar.task.important'),
    task.overdue
      ? t('calendar.task.overdue', { date: formatCalendarDate(task.day) })
      : task.status === 'snoozed' && t('calendar.task.snoozed'),
  ];
  return parts.filter(Boolean).join(' · ') || null;
}

export interface TaskListItemProps {
  task: TaskSummary;
  onPress: () => void;
  variant?: ListItemProps['variant'];
}

export function TaskListItem({ task, onPress, variant = 'card' }: TaskListItemProps) {
  const done = task.status === 'done';
  return (
    <ListItem
      variant={variant}
      tone={task.overdue ? 'warning' : 'default'}
      icon={done ? 'check-circle' : (KIND_ICONS[task.kind ?? ''] ?? 'calendar-month-outline')}
      title={taskTitle(task)}
      subtitle={[taskPlace(task), stateText(task)].filter(Boolean).join('\n')}
      onPress={onPress}
    />
  );
}
