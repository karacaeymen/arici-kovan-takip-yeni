import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../../components/ui/Button/Button';
import { EmptyState } from '../../../components/ui/EmptyState/EmptyState';
import { FeedbackButton } from '../../../components/ui/FeedbackButton/FeedbackButton';
import { taskTitle } from '../../../components/ui/TaskListItem/taskText';
import { t } from '../../../i18n';
import { colors, spacing } from '../../../theme';
import { FeedbackModal } from '../components/FeedbackModal';
import { SnoozeSheet } from '../components/SnoozeSheet';
import { TaskActions } from '../components/TaskActions';
import { TaskDetailCard } from '../components/TaskDetailCard';
import { useContentFeedback } from '../hooks/useContentFeedback';
import { useTaskDetail } from '../hooks/useTaskDetail';

/** Ekran başlığı (rota düzeni `i18n`'i import edemediği için buradan verilir). */
export const taskDetailTitle = () => t('calendar.task.title');

/**
 * Görev detayı (TODO.md T4.7): bilgiler, tamamla ve ertele; kural önerisinde ayrıca öneriyi kapatma
 * ve "Bu öneri bölgemde farklı" (T4.3). İşlemden sonra ekran açık kalır, "Geri al" görünür.
 */
export function TaskDetailScreen({ id }: { id: string }) {
  const insets = useSafeAreaInsets();
  const view = useTaskDetail(id);
  const feedback = useContentFeedback();
  const [sheet, setSheet] = useState<'snooze' | 'feedback' | null>(null);
  const { task } = view;

  if (!view.loaded) return <View style={styles.screen} />;
  if (!task) {
    return (
      <View style={[styles.screen, styles.center]}>
        <EmptyState
          icon="calendar-remove-outline"
          title={t('calendar.task.notFoundTitle')}
          message={t('calendar.task.notFoundMessage')}
        />
      </View>
    );
  }

  const { ruleId } = task;
  const isOpen = task.status === 'pending' || task.status === 'snoozed';
  const close = () => setSheet(null);

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <TaskDetailCard task={task} />
        {ruleId ? (
          <View>
            {isOpen ? (
              <Button
                variant="text"
                icon="close-circle-outline"
                label={t('calendar.task.dismiss')}
                onPress={view.dismiss}
              />
            ) : null}
            <FeedbackButton
              onPress={() => {
                feedback.reset();
                setSheet('feedback');
              }}
            />
          </View>
        ) : null}
      </ScrollView>
      <View style={[styles.dock, { paddingBottom: insets.bottom + spacing.screen }]}>
        <TaskActions
          status={task.status}
          failed={view.failed}
          onComplete={view.complete}
          onSnooze={() => setSheet('snooze')}
          onUndo={view.reopen}
        />
      </View>
      <SnoozeSheet
        visible={sheet === 'snooze'}
        options={view.snoozeOptions}
        onSelect={(days) => {
          view.snooze(days);
          close();
        }}
        onClose={close}
      />
      {ruleId ? (
        <FeedbackModal
          visible={sheet === 'feedback'}
          subject={taskTitle(task)}
          commentMaxLength={feedback.commentMaxLength}
          submitting={feedback.submitting}
          result={feedback.result}
          failed={feedback.failed}
          onSubmit={(values) =>
            void feedback.submit({ type: 'rule', ruleId }, values, {
              climateProfileCode: view.climateProfileCode,
              suggestedOn: task.dueOn,
            })
          }
          onClose={close}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  center: { justifyContent: 'center' },
  content: { padding: spacing.screen, gap: spacing.lg },
  dock: {
    padding: spacing.screen,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
});
