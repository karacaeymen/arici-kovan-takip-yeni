import { useRouter } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../../components/ui/Button/Button';
import { EmptyState } from '../../../components/ui/EmptyState/EmptyState';
import { TextField } from '../../../components/ui/TextField/TextField';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';
import { RelocationSummary } from '../components/RelocationSummary';
import { RelocationTargetPicker } from '../components/RelocationTargetPicker';
import { useRelocation } from '../hooks/useRelocation';

/** Ekran başlığı (rota düzeni `i18n`'i import edemediği için buradan verilir). */
export const hiveRelocateTitle = () => t('hive.relocate.title');

/**
 * Kovan taşıma (TODO.md T2.6): tek kovan da toplu seçim de bu ekrandan taşınır. Hedef arılık
 * seçilir, isteğe bağlı not yazılır; taşınınca listeye geri dönülür.
 */
export function HiveRelocateScreen({ hiveIds }: { hiveIds: readonly string[] }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const relocation = useRelocation(hiveIds);

  if (!relocation.loaded) return <View style={styles.screen} />;

  const selectable = relocation.targets.filter((target) => !target.current);
  if (relocation.numbers.length === 0 || selectable.length === 0) {
    const missing = relocation.numbers.length === 0;
    return (
      <View style={[styles.screen, styles.center]}>
        <EmptyState
          icon={missing ? 'beehive-off-outline' : 'map-marker-plus-outline'}
          title={t(missing ? 'hive.relocate.missingTitle' : 'hive.relocate.noTargetsTitle')}
          message={t(missing ? 'hive.relocate.missingMessage' : 'hive.relocate.noTargetsMessage')}
        />
      </View>
    );
  }

  const submit = () => {
    if (relocation.submit()) router.back();
  };
  const { errors } = relocation;

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <RelocationSummary numbers={relocation.numbers} fromNames={relocation.fromNames} />
        <RelocationTargetPicker
          options={relocation.targets}
          value={relocation.target}
          error={errors.target ?? null}
          onChange={relocation.setTarget}
        />
        <TextField
          label={t('hive.relocate.notes')}
          placeholder={t('hive.relocate.notesPlaceholder')}
          hint={t('hive.relocate.notesHint')}
          value={relocation.notes}
          onChangeText={relocation.setNotes}
          error={errors.notes ? t(`hive.relocate.errors.notes_${errors.notes}`) : null}
          autoCapitalize="sentences"
        />
      </ScrollView>
      <View style={[styles.dock, { paddingBottom: insets.bottom + spacing.screen }]}>
        {relocation.failed ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {t('hive.relocate.errors.unknown')}
          </Text>
        ) : null}
        <Button label={t('hive.relocate.save')} icon="truck-outline" onPress={submit} />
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
