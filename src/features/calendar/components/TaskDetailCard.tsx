import { StyleSheet, Text, View } from 'react-native';

import { Card } from '../../../components/ui/Card/Card';
import {
  taskPlace,
  taskReason,
  type TaskSummary,
  taskTitle,
} from '../../../components/ui/TaskListItem/taskText';
import { t } from '../../../i18n';
import { formatCalendarDate } from '../../../lib/format';
import { colors, spacing, typography } from '../../../theme';

// Görev detayındaki bilgi kartı (TODO.md T4.7): başlık, gerekçe, gün ve uygun dönem, yer, öncelik.

export interface TaskDetail extends TaskSummary {
  dueOn: string;
  windowEndsOn: string | null;
  notes: string | null;
}

function rowsOf(task: TaskDetail): { label: string; value: string }[] {
  const place = taskPlace(task);
  const date = formatCalendarDate;
  return [
    { label: t('calendar.task.dueOn'), value: date(task.dueOn) },
    task.windowEndsOn && {
      label: t('calendar.task.window'),
      value: t('calendar.task.windowRange', {
        from: date(task.dueOn),
        to: date(task.windowEndsOn),
      }),
    },
    task.status === 'snoozed' && {
      label: t('calendar.task.snoozedUntil'),
      value: date(task.day),
    },
    task.status === 'done' && { label: t('calendar.task.doneOn'), value: date(task.day) },
    place && { label: t('calendar.task.place'), value: place },
    task.priority && {
      label: t('calendar.task.priority'),
      value: t(`calendar.task.priorities.${task.priority}`),
    },
  ].filter((row) => !!row);
}

export function TaskDetailCard({ task }: { task: TaskDetail }) {
  const reason = taskReason(task);
  return (
    <Card>
      <Text accessibilityRole="header" style={styles.title}>
        {taskTitle(task)}
      </Text>
      {task.overdue ? (
        <Text style={styles.overdue}>
          {t('calendar.task.overdue', { date: formatCalendarDate(task.day) })}
        </Text>
      ) : null}
      {reason ? <Text style={styles.text}>{reason}</Text> : null}
      {task.notes ? <Text style={styles.text}>{task.notes}</Text> : null}
      {rowsOf(task).map(({ label, value }) => (
        <View key={label} accessible accessibilityLabel={`${label}: ${value}`} style={styles.row}>
          <Text style={styles.label}>{label}</Text>
          <Text style={styles.value}>{value}</Text>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.heading, color: colors.text },
  overdue: { ...typography.bodyStrong, color: colors.warning },
  text: { ...typography.body, color: colors.text },
  row: { paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  label: { ...typography.caption, color: colors.textMuted },
  value: { ...typography.bodyStrong, color: colors.text },
});
