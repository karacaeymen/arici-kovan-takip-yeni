import { useRouter } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../../components/ui/Button/Button';
import { EmptyState } from '../../../components/ui/EmptyState/EmptyState';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';
import { TreatmentForm } from '../components/TreatmentForm';
import { TreatmentProductPicker } from '../components/TreatmentProductPicker';
import { useTreatmentForm } from '../hooks/useTreatmentForm';

/** Ekran başlığı (rota düzeni `i18n`'i import edemediği için buradan verilir). */
export const treatmentCreateTitle = () => t('treatment.title');

/** Bu sayıdan fazla kovan seçildiyse numaralar kısaltılır ("No. 1, 2 ve 12 kovan daha"). */
const SHOWN_NUMBERS = 8;

/**
 * İlaçlama kaydı (TODO.md T3.3): tek kovan da toplu seçim de bu ekrandan ilaçlanır. Üstte
 * kovanlar, sonra ilaç seçimi ve form alanları; arınma önizlemesi servisten gelir. Kaydedilince
 * geri dönülür.
 */
export function TreatmentCreateScreen({ hiveIds }: { hiveIds: readonly string[] }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const form = useTreatmentForm(hiveIds);
  const { values, errors } = form;

  if (!form.loaded) return <View style={styles.screen} />;
  if (form.numbers.length === 0) {
    return (
      <View style={[styles.screen, styles.center]}>
        <EmptyState
          icon="beehive-off-outline"
          title={t('treatment.missingTitle')}
          message={t('treatment.missingMessage')}
        />
      </View>
    );
  }

  const submit = () => {
    if (form.submit()) router.back();
  };
  const formError = form.failed
    ? t('treatment.errors.unknown')
    : errors.form
      ? t('treatment.errors.form_no_hives')
      : null;
  const shown = form.numbers.slice(0, SHOWN_NUMBERS).join(', ');
  const rest = form.numbers.length - SHOWN_NUMBERS;

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.intro}>
          <Text accessibilityRole="header" style={styles.hive}>
            {t('treatment.count', { count: form.numbers.length })}
          </Text>
          <Text style={styles.numbers}>
            {rest > 0
              ? t('treatment.numbersMore', { numbers: shown, count: rest })
              : t('treatment.numbers', { numbers: shown })}
          </Text>
          <Text style={styles.muted}>{t('treatment.intro')}</Text>
        </View>
        <TreatmentProductPicker
          options={form.products}
          productCode={values.productCode}
          productName={values.productName}
          error={errors.productCode ?? null}
          onSelect={form.selectProduct}
          onTextChange={form.setProductText}
        />
        <TreatmentForm
          values={values}
          errors={errors}
          preview={form.preview}
          onChange={form.change}
          onNotesChange={form.setNotes}
          dictation={form.dictation}
        />
      </ScrollView>
      <View style={[styles.dock, { paddingBottom: insets.bottom + spacing.screen }]}>
        {formError ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {formError}
          </Text>
        ) : null}
        <Button label={t('treatment.save')} icon="check" onPress={submit} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  center: { justifyContent: 'center' },
  content: { padding: spacing.screen, gap: spacing.xl },
  intro: { gap: spacing.xs },
  hive: { ...typography.title, color: colors.text },
  numbers: { ...typography.bodyStrong, color: colors.text },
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
