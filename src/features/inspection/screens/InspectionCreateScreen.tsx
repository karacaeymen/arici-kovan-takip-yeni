import { useRouter } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../../components/ui/Button/Button';
import { EmptyState } from '../../../components/ui/EmptyState/EmptyState';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';
import { FrameCounterSection } from '../components/FrameCounterSection';
import { NotesSection } from '../components/NotesSection';
import { QueenStatusSection } from '../components/QueenStatusSection';
import { VarroaCalculatorSection } from '../components/VarroaCalculatorSection';
import { useInspectionForm } from '../hooks/useInspectionForm';

/** Ekran başlığı (rota düzeni `i18n`'i import edemediği için buradan verilir). */
export const inspectionCreateTitle = () => t('inspection.title');

/**
 * Hızlı kovan denetimi (TODO.md T3.1): çerçeveler, kraliçe ve huy, varroa sayımı ve not. Her bölüm
 * ayrı bileşendir; durum `useInspectionForm`'da. Kaydedilince geri dönülür.
 */
export function InspectionCreateScreen({ hiveId }: { hiveId: string }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const form = useInspectionForm(hiveId);
  const { values, errors } = form;

  if (!form.loaded) return <View style={styles.screen} />;
  if (!form.hive) {
    return (
      <View style={[styles.screen, styles.center]}>
        <EmptyState
          icon="beehive-off-outline"
          title={t('inspection.missingTitle')}
          message={t('inspection.missingMessage')}
        />
      </View>
    );
  }

  const submit = () => {
    if (form.submit()) router.back();
  };
  const formError = form.failed
    ? t('inspection.errors.unknown')
    : errors.form
      ? t('inspection.errors.form_empty')
      : null;

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.intro}>
          <Text accessibilityRole="header" style={styles.hive}>
            {t('inspection.hive', { number: form.hive.number })}
          </Text>
          <Text style={styles.muted}>{t('inspection.intro')}</Text>
        </View>
        <FrameCounterSection
          beeFrames={values.beeFrames}
          broodFrames={values.broodFrames}
          honeyFrames={values.honeyFrames}
          onChange={form.change}
        />
        <QueenStatusSection
          queenStatus={values.queenStatus}
          temperament={values.temperament}
          onQueenStatusChange={(queenStatus) => form.change({ queenStatus })}
          onTemperamentChange={(temperament) => form.change({ temperament })}
        />
        <VarroaCalculatorSection
          method={values.varroaMethod}
          miteCount={values.varroaMiteCount}
          sampleSize={values.varroaSampleSize}
          errors={{ miteCount: errors.varroaMiteCount, sampleSize: errors.varroaSampleSize }}
          summary={form.varroa}
          onMethodChange={form.setVarroaMethod}
          onMiteCountChange={(varroaMiteCount) => form.change({ varroaMiteCount })}
          onSampleSizeChange={(varroaSampleSize) => form.change({ varroaSampleSize })}
        />
        <NotesSection
          value={values.notes}
          error={errors.notes ?? null}
          onChange={form.setNotes}
          dictation={form.dictation}
        />
      </ScrollView>
      <View style={[styles.dock, { paddingBottom: insets.bottom + spacing.screen }]}>
        {formError ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {formError}
          </Text>
        ) : null}
        <Button label={t('inspection.save')} icon="check" onPress={submit} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  center: { justifyContent: 'center' },
  content: { padding: spacing.screen, gap: spacing.xxl },
  intro: { gap: spacing.xs },
  hive: { ...typography.title, color: colors.text },
  muted: { ...typography.body, color: colors.textMuted },
  dock: {
    gap: spacing.sm,
    padding: spacing.screen,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  error: { ...typography.captionStrong, color: colors.danger },
});
