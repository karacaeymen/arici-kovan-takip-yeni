import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { HoneyFill } from '../HoneyFill/HoneyFill';

import {
  colors,
  CONTROL_BORDER,
  CONTROL_HEIGHT,
  MIN_TOUCH_SIZE,
  PRESS_SCALE,
  radius,
  shadows,
  spacing,
  typography,
} from '../../../theme';

// Saha düğmesi (TODO.md T0.8; tasarım v5 "Petek ve cam"). 56 dp yükseklik, kalın yazı, hap biçimi.
// - primary: bal geçişli zemin, koyu yazı (ekranın ana eylemi)
// - secondary: buzlu cam zemin, beyaz kenar
// - danger: buzlu cam zemin, kırmızı kenar ve yazı (çıkış, kraliçe yok gibi geri alınması zor eylem)
// - text: zeminsiz koyu yazı (ikincil eylem, ör. "E-postayı değiştir"); `destructive` ile kırmızı

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'text';
  /** Yalnızca `text` düğmede: kırmızı yazı. */
  destructive?: boolean;
  icon?: IconName;
  disabled?: boolean;
  /** İşlem sürerken: düğme basılamaz ve dönen gösterge görünür. */
  loading?: boolean;
}

const LABEL_COLOR = {
  primary: colors.onPrimary,
  secondary: colors.text,
  danger: colors.danger,
  text: colors.text,
} as const;

export function Button({
  label,
  onPress,
  variant = 'primary',
  destructive,
  icon,
  disabled,
  loading,
}: ButtonProps) {
  const inactive = disabled === true || loading === true;
  const isText = variant === 'text';
  const labelColor = inactive
    ? colors.textDisabled
    : isText && destructive
      ? colors.danger
      : LABEL_COLOR[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading === true }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        pressed && styles[`${variant}Pressed`],
        pressed && styles.pressed,
        inactive && (isText ? styles.textDisabled : styles.disabled),
      ]}
    >
      {({ pressed }) => (
        <>
          {variant === 'primary' && !inactive ? <HoneyFill pressed={pressed} /> : null}
          {loading ? (
            <ActivityIndicator color={variant === 'danger' ? colors.danger : colors.text} />
          ) : (
            <>
              {icon ? <MaterialCommunityIcons name={icon} size={24} color={labelColor} /> : null}
              <Text style={[styles.label, { color: labelColor }]}>{label}</Text>
            </>
          )}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: CONTROL_HEIGHT,
    minWidth: MIN_TOUCH_SIZE,
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'transparent',
    overflow: 'hidden',
  },
  primary: { backgroundColor: colors.primary, borderColor: colors.honeyEdge, ...shadows.honey },
  primaryPressed: { backgroundColor: colors.primaryPressed },
  secondary: {
    backgroundColor: colors.glassButton,
    borderColor: colors.glassBorder,
    ...shadows.card,
  },
  secondaryPressed: { backgroundColor: colors.glassButtonPressed },
  danger: {
    backgroundColor: colors.glassButton,
    borderColor: colors.dangerEdge,
    borderWidth: CONTROL_BORDER - 0.5,
  },
  dangerPressed: { backgroundColor: colors.dangerBackground },
  text: { minHeight: MIN_TOUCH_SIZE, paddingHorizontal: spacing.md },
  textPressed: { backgroundColor: colors.surfaceAlt },
  disabled: { backgroundColor: colors.disabledBackground, borderColor: 'transparent' },
  textDisabled: { backgroundColor: 'transparent' },
  // Basılınca hafifçe küçülür (tasarım: basılı hal); renk değişimi asıl işarettir.
  pressed: { transform: [{ scale: PRESS_SCALE }] },
  label: { ...typography.button, textAlign: 'center' },
});
