import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../../components/ui/Button/Button';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';

// Görev detayının alttaki eylemleri (TODO.md T4.7): açık görevde tamamla ve ertele; tamamlanan ya
// da kapatılan görevde durumu ve "Geri al".

export interface TaskActionsProps {
  status: 'pending' | 'done' | 'snoozed' | 'dismissed';
  failed: boolean;
  onComplete: () => void;
  onSnooze: () => void;
  onUndo: () => void;
}

export function TaskActions({ status, failed, onComplete, onSnooze, onUndo }: TaskActionsProps) {
  const closed = status === 'done' || status === 'dismissed';
  return (
    <View style={styles.actions}>
      {failed ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {t('calendar.task.failed')}
        </Text>
      ) : null}
      {closed ? (
        <>
          <Text accessibilityLiveRegion="polite" style={styles.status}>
            {t(status === 'done' ? 'calendar.task.statusDone' : 'calendar.task.statusDismissed')}
          </Text>
          <Button
            variant="secondary"
            icon="undo"
            label={t('calendar.task.undo')}
            onPress={onUndo}
          />
        </>
      ) : (
        <>
          <Button icon="check" label={t('calendar.task.complete')} onPress={onComplete} />
          <Button
            variant="secondary"
            icon="clock-outline"
            label={t('calendar.task.snooze')}
            onPress={onSnooze}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { gap: spacing.sm },
  status: { ...typography.bodyStrong, color: colors.text, textAlign: 'center' },
  error: { ...typography.captionStrong, color: colors.danger },
});
