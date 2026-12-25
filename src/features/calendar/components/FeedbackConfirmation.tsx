import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../../components/ui/Button/Button';
import { t } from '../../../i18n';
import { colors, radius, spacing, typography } from '../../../theme';

// Geri bildirimden sonraki kısa teşekkür (TODO.md T4.3). `queued`: telefonda bekliyor, internet
// gelince gönderilecek; arıcının yeniden göndermesi gerekmez.

export interface FeedbackConfirmationProps {
  result: 'sent' | 'queued';
  onDone: () => void;
}

export function FeedbackConfirmation({ result, onDone }: FeedbackConfirmationProps) {
  const sent = result === 'sent';
  return (
    <View style={styles.body}>
      <View
        accessibilityLiveRegion="polite"
        style={[styles.message, sent ? styles.sent : styles.queued]}
      >
        <MaterialCommunityIcons
          name={sent ? 'check-circle-outline' : 'cloud-clock-outline'}
          size={28}
          color={sent ? colors.success : colors.info}
        />
        <Text style={styles.text}>
          {t(sent ? 'calendar.feedback.sent' : 'calendar.feedback.queued')}
        </Text>
      </View>
      <Button label={t('calendar.feedback.done')} onPress={onDone} />
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.lg },
  message: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.plate,
  },
  sent: { backgroundColor: colors.successBackground },
  queued: { backgroundColor: colors.infoBackground },
  text: { ...typography.body, flex: 1, color: colors.text },
});
