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

// Bal sağımı formu (TODO.md T3.5). Değerler, hata türleri ve eylemler `useHarvestForm`'dan props
// ile gelir. Miktar kovan başınadır; toplu sağımda her kovana aynı miktar yazılır.

const SHOWN_NUMBERS = 8;

export interface HarvestFormProps {
  /** Sağılan kovanların numaraları. */
  numbers: readonly number[];
  values: { harvestedOn: string; frameCount: string; weightKg: string; notes: string };
  errors: {
    harvestedOn?: 'invalid' | 'future';
    frameCount?: 'invalid';
    weightKg?: 'invalid';
    amount?: 'required';
    notes?: 'too_long';
  };
  failed: boolean;
  setHarvestedOn: (value: string) => void;
  setFrameCount: (value: string) => void;
  setWeightKg: (value: string) => void;
  setNotes: (value: string) => void;
  /** Not alanına sesle yazma; yoksa mikrofon gösterilmez. */
  dictation?: FieldDictation;
  onSubmit: () => void;
}

function hivesTitle(numbers: readonly number[]) {
  if (numbers.length === 1) return t('harvest.hive', { number: numbers[0] ?? '' });
  const shown = numbers.slice(0, SHOWN_NUMBERS).join(', ');
  const rest = numbers.length - SHOWN_NUMBERS;
  return rest > 0
    ? t('harvest.hivesMore', { count: numbers.length, numbers: shown, rest })
    : t('harvest.hives', { count: numbers.length, numbers: shown });
}

export function HarvestForm(props: HarvestFormProps) {
  const { values, errors } = props;
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.intro}>
          <Text accessibilityRole="header" style={styles.hive}>
            {hivesTitle(props.numbers)}
          </Text>
          <Text style={styles.muted}>{t('harvest.intro')}</Text>
        </View>
        <TextField
          label={t('harvest.harvestedOn')}
          hint={t('harvest.harvestedOnHint')}
          value={values.harvestedOn}
          onChangeText={props.setHarvestedOn}
          error={errors.harvestedOn ? t(`harvest.errors.harvestedOn_${errors.harvestedOn}`) : null}
          keyboardType="numbers-and-punctuation"
          maxLength={10}
        />
        <TextField
          label={t('harvest.weightKg')}
          hint={t('harvest.weightKgHint')}
          value={values.weightKg}
          onChangeText={props.setWeightKg}
          error={
            errors.weightKg
              ? t('harvest.errors.weightKg_invalid')
              : errors.amount
                ? t('harvest.errors.amount_required')
                : null
          }
          keyboardType="decimal-pad"
          maxLength={7}
        />
        <TextField
          label={t('harvest.frameCount')}
          hint={t('harvest.frameCountHint')}
          value={values.frameCount}
          onChangeText={props.setFrameCount}
          error={errors.frameCount ? t('harvest.errors.frameCount_invalid') : null}
          keyboardType="number-pad"
          maxLength={3}
        />
        <TextField
          label={t('harvest.notes.label')}
          placeholder={t('harvest.notes.placeholder')}
          {...dictationFieldProps(props.dictation, t('harvest.notes.hint'))}
          value={values.notes}
          onChangeText={props.setNotes}
          error={errors.notes ? t('harvest.errors.notes_too_long') : null}
          autoCapitalize="sentences"
        />
      </ScrollView>
      <View style={[styles.dock, { paddingBottom: insets.bottom + spacing.screen }]}>
        {props.failed ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {t('harvest.errors.unknown')}
          </Text>
        ) : null}
        <Button label={t('harvest.save')} icon="check" onPress={props.onSubmit} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  content: { padding: spacing.screen, gap: spacing.xl },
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
