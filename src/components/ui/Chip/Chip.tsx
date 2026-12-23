import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable, StyleSheet, Text } from 'react-native';

import { HoneyFill } from '../HoneyFill/HoneyFill';

import {
  colors,
  CONTROL_BORDER,
  MIN_TOUCH_SIZE,
  radius,
  spacing,
  typography,
} from '../../../theme';

// Seçilebilir etiket (TODO.md T0.8; tasarım v5 hap): mizaç, süzgeç gibi. Seçiliyken bal geçişli ve onay işaretli;
// seçili değilken buzlu cam
// (renk tek başına anlam taşımasın); ekran okuyucuya "seçili" bildirilir. En az 56 dp.

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  disabled?: boolean;
}

export function Chip({ label, selected = false, onPress, disabled }: ChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled: disabled === true }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        pressed && (selected ? styles.selectedPressed : styles.pressed),
        selected && !pressed && styles.selected,
        disabled && styles.disabled,
      ]}
    >
      {selected && !disabled ? <HoneyFill /> : null}
      {selected ? <MaterialCommunityIcons name="check" size={20} color={colors.onPrimary} /> : null}
      <Text style={[styles.text, selected && styles.selectedText, disabled && styles.disabledText]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: MIN_TOUCH_SIZE,
    minWidth: MIN_TOUCH_SIZE,
    flexDirection: 'row',
    gap: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: CONTROL_BORDER - 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.glassButton,
    overflow: 'hidden',
  },
  pressed: { backgroundColor: colors.glassButtonPressed, borderColor: colors.borderStrong },
  selected: { backgroundColor: colors.primary, borderColor: colors.honeyEdge },
  selectedPressed: { backgroundColor: colors.primaryPressed, borderColor: colors.honeyEdge },
  disabled: { backgroundColor: colors.disabledBackground, borderColor: colors.border },
  text: { ...typography.button, color: colors.text },
  selectedText: { color: colors.onPrimary },
  disabledText: { color: colors.textDisabled },
});
