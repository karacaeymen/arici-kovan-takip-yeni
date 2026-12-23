import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable, StyleSheet, Text } from 'react-native';

import { HoneyFill } from '../HoneyFill/HoneyFill';

import {
  colors,
  CONTROL_HEIGHT,
  PRESS_SCALE,
  radius,
  shadows,
  spacing,
  typography,
} from '../../../theme';
import type { IconName } from '../Button/Button';

// Yüzen ana eylem düğmesi (tasarım v4–v5): sağ altta, cam sekme çubuğunun üstünde,
// bal geçişli hap biçiminde. Konumunu ekran verir (`style` yok; ekran bir kapsayıcıyla yerleştirir).

export interface FloatingButtonProps {
  label: string;
  icon: IconName;
  onPress: () => void;
}

export function FloatingButton({ label, icon, onPress }: FloatingButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      {({ pressed }) => (
        <>
          <HoneyFill pressed={pressed} />
          <MaterialCommunityIcons name={icon} size={24} color={colors.onPrimary} />
          <Text style={styles.label}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: CONTROL_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingLeft: spacing.lg,
    paddingRight: spacing.xl,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.honeyEdge,
    backgroundColor: colors.primary,
    ...shadows.floating,
  },
  pressed: { backgroundColor: colors.primaryPressed, transform: [{ scale: PRESS_SCALE }] },
  label: { ...typography.button, color: colors.onPrimary },
});
