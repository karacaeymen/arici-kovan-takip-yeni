import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, CONTROL_BORDER, radius, shadows, spacing, typography } from '../../../theme';
import type { IconName } from '../Button/Button';

// Liste satırı (TODO.md T0.8; tasarım v2, kart hâli v5 buzlu cam): solda isteğe bağlı ikon, başlık ve açıklama; sağda
// değer ya da ok. `onPress` verilirse satır düğmedir; en az 64 dp yükseklik.
// - `row`: grup içindeki satır (alt çizgili)
// - `card`: tek başına duran yuvarlak kart satır (Ayarlar); `tone="warning"` turuncu kenarlı

export interface ListItemProps {
  title: string;
  subtitle?: string | null;
  /** Sağda gösterilen kısa değer (ör. "12 kovan"). */
  value?: string | null;
  icon?: IconName;
  onPress?: () => void;
  destructive?: boolean;
  disabled?: boolean;
  variant?: 'row' | 'card';
  tone?: 'default' | 'warning';
}

export function ListItem({
  title,
  subtitle,
  value,
  icon,
  onPress,
  destructive,
  disabled,
  variant = 'row',
  tone = 'default',
}: ListItemProps) {
  const label = [title, subtitle, value].filter(Boolean).join(', ');
  const titleColor = disabled ? colors.textDisabled : destructive ? colors.danger : colors.text;
  const iconColor = disabled
    ? colors.textDisabled
    : destructive
      ? colors.danger
      : tone === 'warning'
        ? colors.warning
        : colors.secondary;
  const rowStyle = [
    styles.row,
    variant === 'card' && styles.card,
    variant === 'card' && tone === 'warning' && styles.cardWarning,
  ];

  const content = (
    <>
      {icon ? (
        <View style={styles.icon}>
          <MaterialCommunityIcons name={icon} size={26} color={iconColor} />
        </View>
      ) : null}
      <View style={styles.texts}>
        <Text style={[styles.title, { color: titleColor }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.subtitle, disabled && styles.disabledText]}>{subtitle}</Text>
        ) : null}
      </View>
      {value ? <Text style={styles.value}>{value}</Text> : null}
      {onPress && !destructive ? (
        <MaterialCommunityIcons
          testID="list-item-chevron"
          name="chevron-right"
          size={24}
          color={colors.textMuted}
        />
      ) : null}
    </>
  );

  if (!onPress) {
    return (
      <View accessible accessibilityLabel={label} style={rowStyle}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled === true }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [...rowStyle, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  card: {
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.glassBorder,
    borderBottomColor: colors.glassBorder,
    borderRadius: radius.lg,
    backgroundColor: colors.glassCard,
    ...shadows.card,
  },
  cardWarning: {
    borderWidth: CONTROL_BORDER,
    borderBottomWidth: CONTROL_BORDER,
    borderColor: colors.warning,
    borderBottomColor: colors.warning,
  },
  pressed: { backgroundColor: colors.surfaceAlt },
  icon: { width: 28, alignItems: 'center' },
  texts: { flex: 1, gap: 2 },
  title: { ...typography.bodyStrong, lineHeight: 24 },
  subtitle: { ...typography.body, color: colors.textMuted },
  disabledText: { color: colors.textDisabled },
  value: { ...typography.caption, maxWidth: '46%', textAlign: 'right', color: colors.textMuted },
});
