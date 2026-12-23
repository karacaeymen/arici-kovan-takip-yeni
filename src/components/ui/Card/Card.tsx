import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, CONTROL_BORDER, PRESS_SCALE, radius, shadows, spacing } from '../../../theme';

// Kart (TODO.md T0.8; tasarım v5 "Petek ve cam"): kovan, görev ve hava kartlarının ortak kutusu.
// Buzlu cam: yarı saydam beyaz zemin (arkadaki petek deseni hafifçe görünür), beyaz kenar, 28 köşe
// ve iOS'ta yumuşak bal gölgesi.
// `onPress` verilirse tamamı basılabilir olur ve ekran okuyucuya `accessibilityLabel` ile tek
// düğme olarak okunur. `highlight`: bal tonu zemin (ör. bugünün görevi).

export interface CardProps {
  children: ReactNode;
  onPress?: () => void;
  /** Basılabilir kartın ekran okuyucu etiketi. */
  accessibilityLabel?: string;
  /** `warning`: turuncu kenarlı (ör. konumu olmayan arılık). */
  tone?: 'default' | 'highlight' | 'warning';
}

export function Card({ children, onPress, accessibilityLabel, tone = 'default' }: CardProps) {
  const style = [styles.card, tone !== 'default' && styles[tone]];
  if (!onPress) return <View style={style}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [...style, pressed && styles.pressed]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.screen,
    gap: spacing.sm,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.glassCard,
    ...shadows.card,
  },
  warning: { borderWidth: CONTROL_BORDER, borderColor: colors.warning },
  highlight: {
    borderWidth: CONTROL_BORDER,
    borderColor: colors.primaryBorder,
    backgroundColor: colors.primarySoft,
  },
  pressed: { backgroundColor: colors.glassButtonPressed, transform: [{ scale: PRESS_SCALE }] },
});
