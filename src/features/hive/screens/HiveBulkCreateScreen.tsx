import { useRouter } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../../components/ui/Button/Button';
import { EmptyState } from '../../../components/ui/EmptyState/EmptyState';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';
import { BulkHiveRangeInput } from '../components/BulkHiveRangeInput';
import { useBulkHiveCreate } from '../hooks/useBulkHiveCreate';
import { useHiveApiary } from '../hooks/useHiveApiary';

export const hiveBulkCreateTitle = () => t('hive.bulk.title');

/** Toplu kovan ekleme (TODO.md T2.3): numara aralığı; hepsi tek seferde eklenir. */
export function HiveBulkCreateScreen({ apiaryId }: { apiaryId: string }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { loaded, apiary } = useHiveApiary(apiaryId);
  const bulk = useBulkHiveCreate(apiary);

  if (loaded && !apiary) {
    return (
      <View style={[styles.screen, styles.center]}>
        <EmptyState
          icon="map-marker-question-outline"
          title={t('hive.notFoundTitle')}
          message={t('hive.notFoundMessage')}
        />
      </View>
    );
  }

  const submit = () => {
    if (bulk.submit()) router.back();
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {apiary ? (
          <Text style={styles.intro}>{t('hive.bulk.intro', { name: apiary.name })}</Text>
        ) : null}
        <BulkHiveRangeInput
          from={bulk.values.from}
          to={bulk.values.to}
          errors={bulk.errors}
          count={bulk.count}
          max={bulk.max}
          onChangeFrom={bulk.setFrom}
          onChangeTo={bulk.setTo}
        />
      </ScrollView>
      <View style={[styles.dock, { paddingBottom: insets.bottom + spacing.screen }]}>
        {bulk.failed ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {t('hive.errors.unknown')}
          </Text>
        ) : null}
        <Button
          label={
            bulk.count !== null
              ? t('hive.bulk.saveCount', { count: bulk.count })
              : t('hive.bulk.save')
          }
          icon="check"
          onPress={submit}
          disabled={!bulk.ready}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { justifyContent: 'center' },
  content: { padding: spacing.screen, gap: spacing.xl },
  intro: { ...typography.body, color: colors.textMuted },
  dock: {
    gap: spacing.sm,
    padding: spacing.screen,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  error: { ...typography.captionStrong, color: colors.danger },
});
