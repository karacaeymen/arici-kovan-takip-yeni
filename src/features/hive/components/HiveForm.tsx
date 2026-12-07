import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../../components/ui/Button/Button';
import {
  dictationFieldProps,
  type FieldDictation,
} from '../../../components/ui/TextField/dictation';
import { TextField } from '../../../components/ui/TextField/TextField';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';

// Tek kovan ekleme formu (TODO.md T2.3). Değerler, hata türleri ve eylemler `useHiveForm`'dan
// props ile gelir; kaydet düğmesi altta sabittir. Kovan düzenleme (sonraki görevler) de bunu kullanır.

export interface HiveFormProps {
  values: { number: string; name: string; notes: string };
  errors: {
    number?: 'required' | 'invalid' | 'out_of_range' | 'taken';
    name?: 'too_long';
    notes?: 'too_long';
  };
  failed: boolean;
  ready: boolean;
  /** Kovanın ekleneceği arılığın adı (yüklenmediyse `null`). */
  apiaryName: string | null;
  setNumber: (number: string) => void;
  setName: (name: string) => void;
  setNotes: (notes: string) => void;
  /** Not alanına sesle yazma; yoksa mikrofon gösterilmez. */
  dictation?: FieldDictation;
  submitLabel: string;
  onSubmit: () => void;
}

export function HiveForm(props: HiveFormProps) {
  const { values, errors } = props;
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {props.apiaryName ? (
          <Text style={styles.apiary}>{t('hive.create.apiary', { name: props.apiaryName })}</Text>
        ) : null}
        <TextField
          label={t('hive.form.number')}
          hint={t('hive.form.numberHint')}
          value={values.number}
          onChangeText={props.setNumber}
          error={errors.number ? t(`hive.errors.number_${errors.number}`) : null}
          keyboardType="number-pad"
          maxLength={5}
        />
        <TextField
          label={t('hive.form.name')}
          placeholder={t('hive.form.namePlaceholder')}
          hint={t('hive.form.nameHint')}
          value={values.name}
          onChangeText={props.setName}
          error={errors.name ? t(`hive.errors.name_${errors.name}`) : null}
          autoCapitalize="sentences"
          maxLength={60}
        />
        <TextField
          label={t('hive.form.notes')}
          placeholder={t('hive.form.notesPlaceholder')}
          {...dictationFieldProps(props.dictation, t('hive.form.notesHint'))}
          value={values.notes}
          onChangeText={props.setNotes}
          error={errors.notes ? t(`hive.errors.notes_${errors.notes}`) : null}
        />
      </ScrollView>
      <View style={[styles.dock, { paddingBottom: insets.bottom + spacing.screen }]}>
        {props.failed ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {t('hive.errors.unknown')}
          </Text>
        ) : null}
        <Button
          label={props.submitLabel}
          icon="check"
          onPress={props.onSubmit}
          disabled={!props.ready}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.screen, gap: spacing.xl },
  apiary: { ...typography.body, color: colors.textMuted },
  dock: {
    gap: spacing.sm,
    padding: spacing.screen,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  error: { ...typography.captionStrong, color: colors.danger },
});
