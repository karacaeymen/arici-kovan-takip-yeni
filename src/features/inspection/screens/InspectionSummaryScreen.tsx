import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../../components/ui/Button/Button';
import { EmptyState } from '../../../components/ui/EmptyState/EmptyState';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';
import { type SessionSummaryItem, SessionSummaryList } from '../components/SessionSummaryList';
import {
  type InspectionSessionSummaryView,
  useInspectionSessionSummary,
} from '../hooks/useInspectionSession';

export const inspectionSummaryTitle = () => t('inspection.session.summaryTitle');

type Row = InspectionSessionSummaryView['rows'][number];

/** Özet satırı; dikkat isteyen kovan (kraliçesiz, varroa yüksek) turuncu kenarlıdır. */
function toItem(row: Row): SessionSummaryItem {
  const inspection = row.status === 'inspected' ? row.inspection : null;
  return {
    hiveId: row.hive.id,
    number: row.hive.number,
    status: row.status,
    broodFrames: inspection?.broodFrames ?? null,
    queenStatus: inspection?.queenStatus ?? null,
    varroaRate: row.status === 'inspected' ? row.varroaRate : null,
    warning: row.status === 'inspected' && row.needsAttention,
  };
}

/** Toplu denetim özeti (TODO.md T3.2): kovanlar sonuçlarıyla; "Denetimi bitir" oturumu kapatır. */
export function InspectionSummaryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { session, rows, progress, close } = useInspectionSessionSummary();

  if (!session || !progress) {
    return (
      <View style={[styles.screen, styles.center]}>
        <EmptyState
          icon="clipboard-text-off-outline"
          title={t('inspection.session.emptyTitle')}
          message={t('inspection.session.emptyMessage')}
        />
      </View>
    );
  }

  const pending = progress.total - progress.done;
  const finish = () => {
    const apiaryId = session.apiaryId;
    close();
    router.dismissTo({ pathname: '/apiaries/[id]', params: { id: apiaryId } });
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.counts}>
          {t('inspection.session.counts', {
            inspected: progress.inspected,
            skipped: progress.skipped,
            pending,
          })}
        </Text>
        <SessionSummaryList
          items={rows.map(toItem)}
          onOpenHive={(id) => router.push({ pathname: '/hives/[id]', params: { id } })}
        />
      </ScrollView>
      <View style={[styles.dock, { paddingBottom: insets.bottom + spacing.screen }]}>
        <Button label={t('inspection.session.close')} icon="check-all" onPress={finish} />
        {pending > 0 ? (
          <Button
            variant="text"
            icon="arrow-left"
            label={t('inspection.session.backToSession')}
            onPress={() => router.back()}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  center: { justifyContent: 'center', padding: spacing.screen },
  content: { padding: spacing.screen, gap: spacing.lg },
  counts: { ...typography.bodyStrong, color: colors.text },
  dock: {
    gap: spacing.sm,
    padding: spacing.screen,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
});
