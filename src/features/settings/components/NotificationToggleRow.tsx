import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { colors, MIN_TOUCH_SIZE, radius, spacing, typography } from '../../../theme';

// Bildirim ayarındaki aç/kapat satırı (TODO.md T5.4). Satırın tamamına basılır; ekran okuyucu
// tek anahtar olarak okur, içteki `Switch` yalnızca görüntüdür.

export interface NotificationToggleRowProps {
  label: string;
  hint: string;
  value: boolean;
  onChange: (value: boolean) => void;
}

export function NotificationToggleRow({
  label,
  hint,
  value,
  onChange,
}: NotificationToggleRowProps) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.texts}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.hint}>{hint}</Text>
      </View>
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Switch
          value={value}
          trackColor={{ false: colors.borderStrong, true: colors.primary }}
          ios_backgroundColor={colors.borderStrong}
          thumbColor={colors.surface}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: MIN_TOUCH_SIZE,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radius.md,
  },
  pressed: { backgroundColor: colors.surfaceAlt },
  texts: { flex: 1, gap: spacing.xs },
  label: { ...typography.bodyStrong, color: colors.text },
  hint: { ...typography.caption, color: colors.textMuted },
});
