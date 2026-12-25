import { Stack, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '../../../components/ui/EmptyState/EmptyState';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';
import { HiveOverviewCard } from '../components/HiveOverviewCard';
import { type HiveQuickAction, HiveQuickActions } from '../components/HiveQuickActions';
import { HiveTimelineList } from '../components/HiveTimelineList';
import { useHiveTimeline } from '../hooks/useHiveTimeline';

export const hiveDetailTitle = () => t('hive.detail.title');

/**
 * Kovan detayı (TODO.md T3.6): özet kartı, hızlı işlemler ve kovanın tüm kayıtlarının zaman
 * çizelgesi (en yeni üstte). Olayların birleştirilip sıralanması servistedir.
 */
export function HiveDetailScreen({ hiveId }: { hiveId: string }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const view = useHiveTimeline(hiveId);

  const open = (action: HiveQuickAction) => {
    const ids = hiveId;
    switch (action) {
      case 'inspect':
        return router.push({ pathname: '/inspections/[hiveId]/new', params: { hiveId } });
      case 'treat':
        return router.push({ pathname: '/treatments/new', params: { ids } });
      case 'feed':
        return router.push({ pathname: '/feedings/new', params: { ids } });
      case 'harvest':
        return router.push({ pathname: '/harvests/new', params: { ids } });
      case 'relocate':
        return router.push({ pathname: '/hives/relocate', params: { ids } });
      case 'qr':
        return router.push({ pathname: '/hives/qr-print', params: { ids } });
      case 'queen':
        return router.push({ pathname: '/hives/[id]/queen', params: { id: hiveId } });
    }
  };

  if (!view.loaded) return <View style={styles.screen} />;
  const { hive, overview } = view;
  if (!hive) {
    return (
      <View style={styles.screen}>
        <EmptyState
          icon="beehive-outline"
          title={t('hive.detail.notFoundTitle')}
          message={t('hive.detail.notFoundMessage')}
        />
      </View>
    );
  }

  const withdrawal = overview.withdrawal;
  const header = (
    <View style={styles.header}>
      <HiveOverviewCard
        number={hive.number}
        name={hive.name}
        apiaryName={view.apiaryName}
        status={hive.status}
        queen={
          overview.queen && {
            color: overview.queen.color,
            yearLabel: overview.queen.yearLabel,
            birthYear: overview.queen.queen.birthYear,
            ageYears: overview.queen.ageYears,
          }
        }
        lastInspectionOn={overview.lastInspection?.date ?? null}
        withdrawal={
          withdrawal && {
            product: withdrawal.treatment.productCode,
            endsOn: withdrawal.endsOn,
            ongoing: withdrawal.ongoing,
          }
        }
      />
      <HiveQuickActions onAction={open} />
      <Text accessibilityRole="header" style={styles.section}>
        {t('hive.detail.timelineTitle')}
      </Text>
    </View>
  );

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: t('hive.detail.titleNumber', { number: hive.number }) }} />
      <HiveTimelineList
        events={view.events}
        header={header}
        bottomInset={insets.bottom}
        onEnterTreatmentEnd={(id) =>
          router.push({ pathname: '/treatments/[id]/end', params: { id } })
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  header: { gap: spacing.xl, paddingBottom: spacing.md },
  section: { ...typography.heading, color: colors.text },
});
