import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card } from '../../../components/ui/Card/Card';
import {
  colors,
  CONTROL_BORDER,
  MIN_TOUCH_SIZE,
  radius,
  spacing,
  typography,
} from '../../../theme';

import { type CalendarDay, dayLabel, weekdayShort } from './calendarTexts';

// Aylık görünüm (TODO.md T4.7): pazartesi başlayan haftalar; günün altında açık görev sayısı. Güne
// basınca o gün açılır. Yedi sütun telefonda 56 dp genişliğe sığmaz: hücreler satırı boşluksuz
// doldurur ve en az 56 dp yüksektir.

export interface CalendarMonthViewProps {
  weeks: (CalendarDay & { inMonth: boolean })[][];
  onOpenDay: (date: string) => void;
}

export function CalendarMonthView({ weeks, onOpenDay }: CalendarMonthViewProps) {
  return (
    <Card>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.row}
      >
        {weeks[0]?.map(({ weekday }) => (
          <Text key={weekday} numberOfLines={1} adjustsFontSizeToFit style={styles.weekday}>
            {weekdayShort(weekday)}
          </Text>
        ))}
      </View>
      {weeks.map((week) => (
        <View key={week[0]?.date} style={styles.row}>
          {week.map((day) => (
            <Pressable
              key={day.date}
              accessibilityRole="button"
              accessibilityLabel={dayLabel(day)}
              onPress={() => onOpenDay(day.date)}
              style={({ pressed }) => [
                styles.cell,
                day.isToday && styles.today,
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.number, !day.inMonth && styles.outside]}>
                {Number(day.date.slice(8))}
              </Text>
              <View style={[styles.badge, day.openCount > 0 && styles.badgeFilled]}>
                {day.openCount > 0 ? <Text style={styles.count}>{day.openCount}</Text> : null}
              </View>
            </Pressable>
          ))}
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  // Hücreler genişlesin diye kartın iç boşluğunun bir kısmı geri alınır.
  row: { flexDirection: 'row', marginHorizontal: -spacing.md },
  weekday: { ...typography.label, flex: 1, color: colors.textMuted, textAlign: 'center' },
  cell: {
    flex: 1,
    minHeight: MIN_TOUCH_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.plate,
    borderWidth: CONTROL_BORDER,
    borderColor: 'transparent',
  },
  today: { borderColor: colors.primaryBorder },
  pressed: { backgroundColor: colors.surfaceAlt },
  number: { ...typography.bodyStrong, color: colors.text },
  outside: { ...typography.body, color: colors.textMuted },
  // Sayı yokken de yer tutar: satırdaki rakamlar aynı hizada kalsın.
  badge: { minWidth: 24, minHeight: 20, alignItems: 'center', borderRadius: radius.full },
  badgeFilled: { backgroundColor: colors.primarySoft },
  count: { ...typography.label, color: colors.onPrimarySoft },
});
