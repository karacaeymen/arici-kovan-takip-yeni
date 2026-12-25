import { Pressable, StyleSheet, Text, View } from 'react-native';

import { t } from '../../../i18n';
import {
  colors,
  CONTROL_BORDER,
  MIN_TOUCH_SIZE,
  PRESS_SCALE,
  radius,
  spacing,
  typography,
} from '../../../theme';

import { type CalendarMonth, monthName, openCountText } from './calendarTexts';

// Yıllık görünüm (TODO.md T4.7): on iki ay ve açık görev sayıları. Aya basınca aylık görünüm açılır.

export interface CalendarYearViewProps {
  months: CalendarMonth[];
  onOpenMonth: (month: string) => void;
}

export function CalendarYearView({ months, onOpenMonth }: CalendarYearViewProps) {
  return (
    <View style={styles.grid}>
      {months.map(({ month, isCurrent, openCount }) => (
        <Pressable
          key={month}
          accessibilityRole="button"
          accessibilityLabel={[
            monthName(month),
            isCurrent && t('calendar.thisMonth'),
            openCountText(openCount),
          ]
            .filter(Boolean)
            .join(', ')}
          onPress={() => onOpenMonth(month)}
          style={({ pressed }) => [
            styles.month,
            isCurrent && styles.current,
            pressed && styles.pressed,
          ]}
        >
          <Text numberOfLines={1} adjustsFontSizeToFit style={styles.name}>
            {monthName(month)}
          </Text>
          <Text style={[styles.count, openCount > 0 && styles.countFilled]}>
            {openCountText(openCount)}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  month: {
    flexBasis: '30%',
    flexGrow: 1,
    minHeight: MIN_TOUCH_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: CONTROL_BORDER,
    borderColor: colors.glassBorder,
    backgroundColor: colors.glassCard,
  },
  current: { borderColor: colors.primaryBorder },
  pressed: { backgroundColor: colors.glassButtonPressed, transform: [{ scale: PRESS_SCALE }] },
  name: { ...typography.bodyStrong, color: colors.text },
  count: { ...typography.caption, color: colors.textMuted, textAlign: 'center' },
  countFilled: { ...typography.captionStrong, color: colors.secondary },
});
