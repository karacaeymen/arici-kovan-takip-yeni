import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable, StyleSheet, Text } from 'react-native';

import { t } from '../../../i18n';
import { colors, MIN_TOUCH_SIZE, PRESS_SCALE, radius, spacing, typography } from '../../../theme';

// "Bu öneri bölgemde farklı" (TODO.md T4.3): bir önerinin ya da referans içeriğin altında duran
// küçük metin düğmesi. Yalnızca basıldığını bildirir; formu açmak ve içerik kimliğini servise
// iletmek ekranın işidir (takvimde `FeedbackModal`). Zeminsiz ama 56 dp dokunma alanlı.

export interface FeedbackButtonProps {
  onPress: () => void;
  /** Varsayılan: "Bu öneri bölgemde farklı". */
  label?: string;
  disabled?: boolean;
}

export function FeedbackButton({ onPress, label, disabled }: FeedbackButtonProps) {
  const text = label ?? t('ui.feedbackButton.label');
  const color = disabled ? colors.textDisabled : colors.secondary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={text}
      accessibilityState={{ disabled: disabled === true }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <MaterialCommunityIcons name="map-marker-question-outline" size={22} color={color} />
      <Text style={[styles.label, { color }]}>{text}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: MIN_TOUCH_SIZE,
    minWidth: MIN_TOUCH_SIZE,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
  },
  // Basılınca açık bal zemini ve hafif küçülme (tasarım: basılı hal).
  pressed: { backgroundColor: colors.surfaceAlt, transform: [{ scale: PRESS_SCALE }] },
  label: { ...typography.bodyStrong, flexShrink: 1 },
});
