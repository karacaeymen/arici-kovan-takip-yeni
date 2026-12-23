import { Stack, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../../components/ui/Button/Button';
import { EmptyState } from '../../../components/ui/EmptyState/EmptyState';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';
import { ApiaryInfo } from '../components/ApiaryInfo';
import { useApiary, useApiaryHiveCount } from '../hooks/useApiaries';
import { useClimateProfiles } from '../hooks/useClimateProfiles';

export const apiaryDetailTitle = () => t('apiary.detail.title');

/** Arılık detayı (TODO.md T2.2): konum, iklim bölgesi, notlar; kovan sayısı ve ekleme (T2.3);
 * özet panel (T3.7) ve toplu denetim (T3.2). */
export function ApiaryDetailScreen({ id }: { id: string }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { loaded, apiary } = useApiary(id);
  const hives = useApiaryHiveCount(id);
  const climate = useClimateProfiles();

  if (!loaded) return <View style={styles.screen} />;
  if (!apiary) {
    return (
      <View style={[styles.screen, styles.center]}>
        <EmptyState
          icon="map-marker-question-outline"
          title={t('apiary.detail.notFoundTitle')}
          message={t('apiary.detail.notFoundMessage')}
        />
      </View>
    );
  }

  const climateLabel = apiary.climateProfileCode
    ? (climate.find((option) => option.code === apiary.climateProfileCode)?.label ??
      apiary.climateProfileCode)
    : null;

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: apiary.name }} />
      <ScrollView contentContainerStyle={styles.content}>
        <ApiaryInfo
          latitude={apiary.latitude}
          longitude={apiary.longitude}
          climateLabel={climateLabel}
          notes={apiary.notes}
        />
        <Button
          variant="secondary"
          icon="view-dashboard-outline"
          label={t('apiary.detail.openDashboard')}
          onPress={() => router.push({ pathname: '/apiaries/[id]/dashboard', params: { id } })}
        />
        {hives.count > 0 ? (
          <Button
            icon="clipboard-check-multiple-outline"
            label={t('apiary.detail.startSession')}
            onPress={() =>
              router.push({ pathname: '/inspections/session', params: { apiaryId: id } })
            }
          />
        ) : null}
        <Text accessibilityRole="header" style={styles.sectionTitle}>
          {t('apiary.detail.hives')}
        </Text>
        {hives.count > 0 ? (
          <View style={styles.hiveSummary}>
            <Text style={styles.hiveCount}>
              {t('apiary.detail.hivesCount', { count: hives.count })}
            </Text>
            <Button
              variant="text"
              icon="format-list-bulleted"
              label={t('apiary.detail.viewHives')}
              onPress={() => router.push({ pathname: '/hives', params: { apiaryId: id } })}
            />
          </View>
        ) : hives.loaded ? (
          <EmptyState
            icon="beehive-outline"
            title={t('apiary.detail.hivesEmptyTitle')}
            message={t('apiary.detail.hivesEmptyMessage')}
          />
        ) : null}
        <View style={styles.hiveActions}>
          <Button
            icon="plus"
            label={t('apiary.detail.addHive')}
            onPress={() => router.push({ pathname: '/hives/new', params: { apiaryId: id } })}
          />
          <Button
            variant="secondary"
            icon="plus-box-multiple-outline"
            label={t('apiary.detail.addHivesBulk')}
            onPress={() => router.push({ pathname: '/hives/bulk-new', params: { apiaryId: id } })}
          />
        </View>
      </ScrollView>
      <View style={[styles.dock, { paddingBottom: insets.bottom + spacing.md }]}>
        <Button
          variant="secondary"
          icon="pencil-outline"
          label={t('apiary.edit.action')}
          onPress={() => router.push({ pathname: '/apiaries/[id]/edit', params: { id } })}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  center: { justifyContent: 'center' },
  content: { padding: spacing.screen, gap: spacing.sm },
  sectionTitle: { ...typography.label, color: colors.textMuted, marginTop: spacing.lg },
  hiveSummary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  hiveCount: { ...typography.number, color: colors.text },
  hiveActions: { gap: spacing.sm, marginTop: spacing.sm },
  dock: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
});
