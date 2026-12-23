import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useRouter } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../../components/ui/Button/Button';
import { EmptyState } from '../../../components/ui/EmptyState/EmptyState';
import { t } from '../../../i18n';
import { colors, radius, spacing, typography } from '../../../theme';
import { FeedingForm } from '../components/FeedingForm';
import { useFeedingForm } from '../hooks/useFeedingForm';

/** Ekran başlığı (rota düzeni `i18n`'i import edemediği için buradan verilir). */
export const feedingCreateTitle = () => t('feeding.title');

/** Çok kovan seçildiyse numaralar kısaltılır ("No. 1, 2, 3 ve 12 kovan daha"). */
const SHOWN_NUMBERS = 8;

/**
 * Besleme kaydı (TODO.md T3.4): tek kovan da toplu seçim de bu ekrandan beslenir. Besin, kovan
 * başına miktar, gün ve not girilir; her kovana bir kayıt yazılır ve geri dönülür.
 */
export function FeedingCreateScreen({ hiveIds }: { hiveIds: readonly string[] }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const form = useFeedingForm(hiveIds);
  const { values, errors, numbers } = form;

  if (!form.loaded) return <View style={styles.screen} />;
  if (numbers.length === 0) {
    return (
      <View style={[styles.screen, styles.center]}>
        <EmptyState
          icon="beehive-off-outline"
          title={t('feeding.missingTitle')}
          message={t('feeding.missingMessage')}
        />
      </View>
    );
  }

  const submit = () => {
    if (form.submit()) router.back();
  };
  const shown = numbers.slice(0, SHOWN_NUMBERS).join(', ');
  const rest = numbers.length - SHOWN_NUMBERS;

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <View style={styles.header}>
            <MaterialCommunityIcons name="cup-water" size={26} color={colors.secondary} />
            <Text accessibilityRole="header" style={styles.count}>
              {t('feeding.count', { count: numbers.length })}
            </Text>
          </View>
          <Text style={styles.numbers}>
            {rest > 0
              ? t('feeding.numbersMore', { numbers: shown, count: rest })
              : t('feeding.numbers', { numbers: shown })}
          </Text>
        </View>
        <FeedingForm
          values={values}
          errors={errors}
          total={form.total}
          onFeedTypeChange={form.setFeedType}
          onAmountChange={(amount) => form.change({ amount })}
          onUnitChange={(unit) => form.change({ unit })}
          onFedOnChange={(fedOn) => form.change({ fedOn })}
          onNotesChange={form.setNotes}
          dictation={form.dictation}
        />
      </ScrollView>
      <View style={[styles.dock, { paddingBottom: insets.bottom + spacing.screen }]}>
        {form.failed ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {t('feeding.errors.unknown')}
          </Text>
        ) : null}
        <Button label={t('feeding.save')} icon="check" onPress={submit} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  center: { justifyContent: 'center' },
  content: { padding: spacing.screen, gap: spacing.xl },
  card: {
    gap: spacing.xs,
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  count: { ...typography.subtitle, color: colors.text },
  numbers: { ...typography.body, color: colors.text },
  dock: {
    gap: spacing.sm,
    padding: spacing.screen,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  error: { ...typography.captionStrong, color: colors.danger },
});
