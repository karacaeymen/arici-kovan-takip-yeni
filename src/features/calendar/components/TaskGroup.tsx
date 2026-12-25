import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../../components/ui/Button/Button';
import { TaskListItem } from '../../../components/ui/TaskListItem/TaskListItem';
import type { TaskSummary } from '../../../components/ui/TaskListItem/taskText';
import { t } from '../../../i18n';
import { spacing } from '../../../theme';

// Görev kümesi (TODO.md T4.7): ilk `limit` görev, fazlası "Hepsini göster" ile açılır. Yüz kovanlı
// bir arılıkta aynı güne yüz görev düşebilir; takvim onların altında kaybolmasın.

export interface TaskGroupProps {
  tasks: readonly TaskSummary[];
  limit: number;
  onOpenTask: (id: string) => void;
}

export function TaskGroup({ tasks, limit, onOpenTask }: TaskGroupProps) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? tasks : tasks.slice(0, limit);
  return (
    <View style={styles.list}>
      {visible.map((task) => (
        <TaskListItem key={task.id} task={task} onPress={() => onOpenTask(task.id)} />
      ))}
      {visible.length < tasks.length ? (
        <Button
          variant="text"
          icon="chevron-down"
          label={t('calendar.showAll', { count: tasks.length })}
          onPress={() => setExpanded(true)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ list: { gap: spacing.sm } });
