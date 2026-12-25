import { StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '../../../components/ui/EmptyState/EmptyState';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';

import { type CalendarDay, dayTitle } from './calendarTexts';
import { TaskGroup } from './TaskGroup';

// Günlük görünüm (TODO.md T4.7): seçili günün görevleri; yoksa boş durum metni.

const LIMIT = 20;

export interface CalendarDayViewProps {
  day: CalendarDay;
  onOpenTask: (id: string) => void;
}

export function CalendarDayView({ day, onOpenTask }: CalendarDayViewProps) {
  if (day.tasks.length === 0) {
    return (
      <EmptyState
        icon="calendar-check-outline"
        title={t('calendar.emptyTitle')}
        message={t('calendar.emptyMessage')}
      />
    );
  }
  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>
        {dayTitle(day)}
      </Text>
      <TaskGroup key={day.date} tasks={day.tasks} limit={LIMIT} onOpenTask={onOpenTask} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  title: { ...typography.heading, color: colors.text },
});
