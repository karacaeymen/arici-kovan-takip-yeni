import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';

import {
  dictationFieldProps,
  type FieldDictation,
} from '../../../components/ui/TextField/dictation';
import { TextField } from '../../../components/ui/TextField/TextField';
import { t } from '../../../i18n';
import { colors, radius, spacing, typography } from '../../../theme';

// İlaçlama formunun alanları (TODO.md T3.3): tarihler, doz, arınma süresi ve not; altında arınma
// önizlemesi. Ürün seçimi ayrı bileşendir (`TreatmentProductPicker`). Değerler, hata türleri ve
// önizleme `useTreatmentForm`'dan props ile gelir.

export interface TreatmentFormFields {
  startedOn: string;
  endedOn: string;
  dose: string;
  withdrawalDays: string;
  notes: string;
}

export interface TreatmentFormProps {
  values: TreatmentFormFields;
  errors: {
    startedOn?: 'invalid' | 'future';
    endedOn?: 'invalid' | 'future' | 'before_start';
    dose?: 'too_long';
    withdrawalDays?: 'required' | 'invalid';
    notes?: 'too_long';
  };
  /** Arınma önizlemesi; hesaplanamıyorsa `null`. */
  preview: { kind: 'none' } | { kind: 'until'; date: string } | null;
  onChange: (patch: Partial<TreatmentFormFields>) => void;
  onNotesChange: (notes: string) => void;
  /** Not alanına sesle yazma; yoksa mikrofon gösterilmez. */
  dictation?: FieldDictation;
}

export function TreatmentForm({
  values,
  errors,
  preview,
  onChange,
  onNotesChange,
  dictation,
}: TreatmentFormProps) {
  return (
    <View style={styles.container}>
      <TextField
        label={t('treatment.startedOn')}
        hint={t('treatment.dateHint')}
        value={values.startedOn}
        onChangeText={(startedOn) => onChange({ startedOn })}
        error={errors.startedOn ? t(`treatment.errors.startedOn_${errors.startedOn}`) : null}
        keyboardType="numbers-and-punctuation"
        maxLength={10}
      />
      <TextField
        label={t('treatment.endedOn')}
        hint={t('treatment.endedOnHint')}
        placeholder={t('treatment.dateHint')}
        value={values.endedOn}
        onChangeText={(endedOn) => onChange({ endedOn })}
        error={errors.endedOn ? t(`treatment.errors.endedOn_${errors.endedOn}`) : null}
        keyboardType="numbers-and-punctuation"
        maxLength={10}
      />
      <TextField
        label={t('treatment.dose')}
        placeholder={t('treatment.dosePlaceholder')}
        value={values.dose}
        onChangeText={(dose) => onChange({ dose })}
        error={errors.dose ? t('treatment.errors.dose_too_long') : null}
        maxLength={100}
      />
      <TextField
        label={t('treatment.withdrawalDays')}
        hint={t('treatment.withdrawalDaysHint')}
        value={values.withdrawalDays}
        onChangeText={(withdrawalDays) => onChange({ withdrawalDays })}
        error={
          errors.withdrawalDays
            ? t(`treatment.errors.withdrawalDays_${errors.withdrawalDays}`)
            : null
        }
        keyboardType="number-pad"
        maxLength={3}
      />
      {preview ? (
        <View style={styles.preview} accessible accessibilityLiveRegion="polite">
          <MaterialCommunityIcons
            name={preview.kind === 'none' ? 'check-circle-outline' : 'calendar-alert'}
            size={24}
            color={preview.kind === 'none' ? colors.success : colors.warning}
          />
          <Text style={styles.previewText}>
            {preview.kind === 'none'
              ? t('treatment.preview.none')
              : t('treatment.preview.until', { date: preview.date })}
          </Text>
        </View>
      ) : null}
      <TextField
        label={t('treatment.notes.label')}
        placeholder={t('treatment.notes.placeholder')}
        {...dictationFieldProps(dictation, t('treatment.notes.hint'))}
        value={values.notes}
        onChangeText={onNotesChange}
        error={errors.notes ? t('treatment.errors.notes_too_long') : null}
        autoCapitalize="sentences"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xl },
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  previewText: { ...typography.bodyStrong, color: colors.text, flex: 1 },
});
