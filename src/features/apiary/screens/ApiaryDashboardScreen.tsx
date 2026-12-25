import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '../../../i18n';
import { spacing } from '../../../theme';
import { AlertSection } from '../components/AlertSection';
import { StatCardGrid } from '../components/StatCardGrid';
import { useApiaryAlerts } from '../hooks/useApiaryAlerts';
import { useApiaryStats } from '../hooks/useApiaryStats';

export const apiaryDashboardTitle = () => t('apiary.dashboard.title');

/**
 * Arılık özet paneli (TODO.md T3.7): bağımsız kartların birleşimi. Her kart kendi hook'uyla
 * okur ve kendi verisi gelince görünür; hava kartı başka
 * özellikte olduğu için rota verir (T5.2).
 */
export function ApiaryDashboardScreen({ id, weatherCard }: { id: string; weatherCard: ReactNode }) {
  const insets = useSafeAreaInsets();
  const stats = useApiaryStats(id);
  const alerts = useApiaryAlerts(id);

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}
      >
        {weatherCard}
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
