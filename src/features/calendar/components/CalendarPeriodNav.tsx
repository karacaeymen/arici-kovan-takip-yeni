import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '../../../components/ui/Button/Button';
import { t } from '../../../i18n';
import { colors, MIN_TOUCH_SIZE, PRESS_SCALE, radius, spacing, typography } from '../../../theme';

import { type CalendarPage, periodTitle } from './calendarTexts';

// Takvimde gezinme (TODO.md T4.7): önceki ve sonraki dönem, ortada dönemin adı. Bugün görünmüyorsa
// altında "Bugün" düğmesi çıkar.

export interface CalendarPeriodNavProps {
  page: CalendarPage;
  /** Bugün bu dönemin içinde mi. */
  showsToday: boolean;
  /** Bir dönem geri (-1) ya da ileri (1). */
  onStep: (step: number) => void;
  onToday: () => void;
}

export function CalendarPeriodNav({ page, showsToday, onStep, onToday }: CalendarPeriodNavProps) {
  const period = t(`calendar.views.${page.view}`).toLowerCase();
  const arrow = (step: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(step < 0 ? 'calendar.previous' : 'calendar.next', { period })}
      onPress={() => onStep(step)}
      style={({ pressed }) => [styles.arrow, pressed && styles.arrowPressed]}
    >
      <MaterialCommunityIcons
        name={step < 0 ? 'chevron-left' : 'chevron-right'}
        size={30}
        color={colors.secondary}
      />
    </Pressable>
  );

  return (
    <View>
      <View style={styles.row}>
        {arrow(-1)}
        <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.title}>
          {periodTitle(page)}
        </Text>
        {arrow(1)}
      </View>
      {showsToday ? null : (
        <Button
          variant="text"
          icon="calendar-today"
          label={t('calendar.today')}
          onPress={onToday}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  title: { ...typography.subtitle, flex: 1, color: colors.text, textAlign: 'center' },
  arrow: {
    width: MIN_TOUCH_SIZE,
    height: MIN_TOUCH_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.glassButton,
  },
  arrowPressed: { backgroundColor: colors.glassButtonPressed, transform: [{ scale: PRESS_SCALE }] },
});
