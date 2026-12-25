import { useRouter } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../../components/ui/Button/Button';
import { EmptyState } from '../../../components/ui/EmptyState/EmptyState';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';
import { TreatmentEndForm } from '../components/TreatmentEndForm';
import { useTreatmentEnd } from '../hooks/useTreatmentEnd';

/** Ekran başlığı (rota düzeni `i18n`'i import edemediği için buradan verilir). */
export const treatmentEndTitle = () => t('treatment.end.title');

/**
 * Süren ilaçlamaya bitiş günü girme (TODO.md T3.3): kovan detayındaki zaman çizelgesinden ya da
 * bal sağımındaki arınma uyarısından açılır. Bitiş bugünle başlar; arınma önizlemesi servisten
 * gelir. Kaydedilince geri dönülür.
 */
export function TreatmentEndScreen({ treatmentId }: { treatmentId: string }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const view = useTreatmentEnd(treatmentId);
  const { treatment, errors } = view;

  if (!view.loaded) return <View style={styles.screen} />;
  if (!treatment || view.alreadyEnded) {
    return (
      <View style={[styles.screen, styles.center]}>
        <EmptyState
          icon={treatment ? 'calendar-check' : 'medical-bag'}
          title={t(treatment ? 'treatment.end.endedTitle' : 'treatment.end.missingTitle')}
          message={t(treatment ? 'treatment.end.endedMessage' : 'treatment.end.missingMessage')}
        />
      </View>
    );
  }

  const submit = () => {
    if (view.submit()) router.back();
  };
  const formError = view.failed
    ? t('treatment.errors.unknown')
    : errors.form
      ? t(`treatment.end.errors.form_${errors.form}`)
      : null;

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <TreatmentEndForm
          productName={view.productName}
          startedOn={treatment.startedOn}
          endedOn={view.values.endedOn}
          error={errors.endedOn}
          preview={view.preview}
          onEndedOnChange={view.setEndedOn}
        />
      </ScrollView>
      <View style={[styles.dock, { paddingBottom: insets.bottom + spacing.screen }]}>
        {formError ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {formError}
          </Text>
        ) : null}
        <Button label={t('treatment.end.save')} icon="check" onPress={submit} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  center: { justifyContent: 'center' },
  content: { padding: spacing.screen, gap: spacing.xl },
  dock: {
    gap: spacing.sm,
    padding: spacing.screen,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  error: { ...typography.captionStrong, color: colors.danger },
});
