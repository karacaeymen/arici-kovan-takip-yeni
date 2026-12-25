import { useRouter } from 'expo-router';
import { HeaderHeightContext } from 'expo-router/react-navigation';
import { useContext } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppLogo } from '../../../components/ui/AppLogo/AppLogo';
import { FlyingBee } from '../../../components/ui/Bee/FlyingBee';
import { FloatingButton } from '../../../components/ui/FloatingButton/FloatingButton';
import { Enter } from '../../../components/ui/Motion/Enter';
import { t } from '../../../i18n';
import { CONTROL_HEIGHT, spacing, TAB_BAR_CLEARANCE } from '../../../theme';
import { TodayTasksCard } from '../components/TodayTasksCard';
import { useTodayTasks } from '../hooks/useTodayTasks';

// Ana Sayfa (tasarım v5 "Petek ve cam"): petek zeminde altıgen logo ve üstünden geçen arı, altında
// bugünün görevleri (T4.7); sağ altta "QR okut" (T2.8). Hava kartı hava özelliğiyle eklenecek.
export function HomeScreen() {
  const router = useRouter();
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  const insets = useSafeAreaInsets();
  const { loaded, tasks } = useTodayTasks();
  const bottom = insets.bottom + TAB_BAR_CLEARANCE;
  return (
    <View style={styles.container}>
      <FlyingBee size={34} style={{ top: headerHeight + spacing.lg }} />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: headerHeight + spacing.lg,
            paddingBottom: bottom + CONTROL_HEIGHT + spacing.lg,
          },
        ]}
        scrollIndicatorInsets={{ top: headerHeight, bottom }}
      >
        <Enter>
          <AppLogo />
        </Enter>
        {loaded ? (
          <TodayTasksCard
            tasks={tasks}
            onOpenTask={(id) => router.push({ pathname: '/tasks/[id]', params: { id } })}
            onOpenCalendar={() => router.push('/calendar')}
          />
        ) : null}
      </ScrollView>
      <View style={[styles.fab, { bottom: bottom - spacing.sm }]}>
        <FloatingButton
          label={t('scanner.open')}
          icon="qrcode-scan"
          onPress={() => router.push('/scanner')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: spacing.xl,
    paddingHorizontal: spacing.screen,
  },
  fab: { position: 'absolute', right: spacing.screen },
});
