import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { t } from '../../../i18n';
import {
  colors,
  CONTROL_BORDER,
  MIN_TOUCH_SIZE,
  radius,
  spacing,
  typography,
} from '../../../theme';

import { type CalendarDay, dayLabel, dayTitle, openCountText } from './calendarTexts';
import { TaskGroup } from './TaskGroup';

// Haftalık görünüm (TODO.md T4.7): pazartesiden pazara yedi gün, her günün altında görevleri. Günün
// başlığına basınca o gün açılır; bugün hem kenarlıkla hem yazıyla belirtilir.

const LIMIT = 4;

export interface CalendarWeekViewProps {
  days: CalendarDay[];
  onOpenDay: (date: string) => void;
  onOpenTask: (id: string) => void;
}

export function CalendarWeekView({ days, onOpenDay, onOpenTask }: CalendarWeekViewProps) {
  return (
    <View style={styles.container}>
      {days.map((day) => (
        <View key={day.date} style={styles.day}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={dayLabel(day)}
            onPress={() => onOpenDay(day.date)}
            style={({ pressed }) => [
              styles.header,
              day.isToday && styles.today,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.texts}>
              <Text style={styles.title}>{dayTitle(day)}</Text>
              <Text style={styles.count}>
                {day.isToday ? `${t('calendar.today')} · ` : ''}
                {openCountText(day.openCount)}
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textMuted} />
          </Pressable>
          {day.tasks.length > 0 ? (
            <TaskGroup tasks={day.tasks} limit={LIMIT} onOpenTask={onOpenTask} />
          ) : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  day: { gap: spacing.sm },
  header: {
    minHeight: MIN_TOUCH_SIZE,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: CONTROL_BORDER,
    borderColor: 'transparent',
  },
  today: { borderColor: colors.primaryBorder, backgroundColor: colors.honeyTint },
  pressed: { backgroundColor: colors.surfaceAlt },
  texts: { flex: 1 },
  title: { ...typography.bodyStrong, color: colors.text },
  count: { ...typography.caption, color: colors.textMuted },
});
