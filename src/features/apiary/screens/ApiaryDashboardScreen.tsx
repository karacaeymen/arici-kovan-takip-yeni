import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '../../../i18n';
import { spacing } from '../../../theme';
import { AlertSection } from '../components/AlertSection';
import { StatCardGrid } from '../components/StatCardGrid';
import { WeatherCardSlot } from '../components/WeatherCardSlot';
import { useApiaryAlerts } from '../hooks/useApiaryAlerts';
import { useApiaryStats } from '../hooks/useApiaryStats';

export const apiaryDashboardTitle = () => t('apiary.dashboard.title');

/**
 * Arılık özet paneli (TODO.md T3.7): bağımsız kartların birleşimi. Her kart kendi hook'uyla
 * okur ve kendi verisi gelince görünür; hava kartının yeri T5.2'de doldurulur.
 */
export function ApiaryDashboardScreen({ id }: { id: string }) {
  const insets = useSafeAreaInsets();
  const stats = useApiaryStats(id);
  const alerts = useApiaryAlerts(id);

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}
      >
        <WeatherCardSlot />
        {alerts.loaded ? <AlertSection alerts={alerts.alerts} /> : null}
        {stats.loaded ? <StatCardGrid stats={stats.stats} /> : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  content: { padding: spacing.screen, gap: spacing.lg },
});
