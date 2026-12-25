import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../../components/ui/Button/Button';
import { Card } from '../../../components/ui/Card/Card';
import { TaskListItem } from '../../../components/ui/TaskListItem/TaskListItem';
import type { TaskSummary } from '../../../components/ui/TaskListItem/taskText';
import { t } from '../../../i18n';
import { colors, radius, typography } from '../../../theme';

// Ana Sayfa'daki bugünün görevleri (TODO.md T4.7): bugünkü ve günü geçmiş açık görevlerin ilk
// birkaçı; fazlası Takvim'de.

const LIMIT = 4;

export interface TodayTasksCardProps {
  tasks: readonly TaskSummary[];
  onOpenTask: (id: string) => void;
  onOpenCalendar: () => void;
}

export function TodayTasksCard({ tasks, onOpenTask, onOpenCalendar }: TodayTasksCardProps) {
  return (
    <Card>
      <Text accessibilityRole="header" style={styles.title}>
        {t('home.todayTasks.title')}
      </Text>
      {tasks.length === 0 ? (
        <Text style={styles.empty}>{t('home.todayTasks.empty')}</Text>
      ) : (
        <View style={styles.list}>
          {tasks.slice(0, LIMIT).map((task) => (
            <TaskListItem
              key={task.id}
              variant="row"
              task={task}
              onPress={() => onOpenTask(task.id)}
            />
          ))}
        </View>
      )}
      {tasks.length > LIMIT ? (
        <Button
          variant="text"
          icon="calendar-month-outline"
          label={t('home.todayTasks.showAll', { count: tasks.length })}
          onPress={onOpenCalendar}
        />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.heading, color: colors.text },
  empty: { ...typography.body, color: colors.textMuted },
  list: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
});
