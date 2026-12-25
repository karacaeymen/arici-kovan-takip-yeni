import { useRouter } from 'expo-router';
import { HeaderHeightContext } from 'expo-router/react-navigation';
import { useContext } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '../../../i18n';
import { colors, spacing, TAB_BAR_CLEARANCE, typography } from '../../../theme';
import { CalendarDayView } from '../components/CalendarDayView';
import { CalendarMonthView } from '../components/CalendarMonthView';
import { CalendarPeriodNav } from '../components/CalendarPeriodNav';
import { CalendarViewSwitcher } from '../components/CalendarViewSwitcher';
import { CalendarWeekView } from '../components/CalendarWeekView';
import { CalendarYearView } from '../components/CalendarYearView';
import { TaskGroup } from '../components/TaskGroup';
import { useCalendarTasks } from '../hooks/useCalendarTasks';

const OVERDUE_LIMIT = 3;

/**
 * Takvim sekmesi (TODO.md T4.7): gün, hafta, ay ve yıl görünümü. Günü geçen açık görevler hangi
 * dönem açık olursa olsun en üstte durur.
 */
export function CalendarScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  const { loaded, overdue, page, showsToday, open, step, goToday } = useCalendarTasks();
  const bottom = insets.bottom + TAB_BAR_CLEARANCE;

  if (!loaded) return <View style={styles.screen} />;

  const openTask = (id: string) => router.push({ pathname: '/tasks/[id]', params: { id } });
  const openDay = (date: string) => open('day', date);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: headerHeight + spacing.lg, paddingBottom: bottom },
      ]}
      scrollIndicatorInsets={{ top: headerHeight, bottom }}
    >
      <CalendarViewSwitcher view={page.view} onChange={(view) => open(view)} />
      {overdue.length > 0 ? (
        <View style={styles.overdue}>
          <Text accessibilityRole="header" style={styles.overdueTitle}>
            {t('calendar.overdue', { count: overdue.length })}
          </Text>
          <TaskGroup tasks={overdue} limit={OVERDUE_LIMIT} onOpenTask={openTask} />
        </View>
      ) : null}
      <CalendarPeriodNav page={page} showsToday={showsToday} onStep={step} onToday={goToday} />
      {page.view === 'day' ? <CalendarDayView day={page.day} onOpenTask={openTask} /> : null}
      {page.view === 'week' ? (
        <CalendarWeekView days={page.days} onOpenDay={openDay} onOpenTask={openTask} />
      ) : null}
      {page.view === 'month' ? <CalendarMonthView weeks={page.weeks} onOpenDay={openDay} /> : null}
      {page.view === 'year' ? (
        <CalendarYearView months={page.months} onOpenMonth={(month) => open('month', month)} />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  content: { paddingHorizontal: spacing.screen, gap: spacing.lg },
  overdue: { gap: spacing.sm },
  overdueTitle: { ...typography.heading, color: colors.warning },
});
