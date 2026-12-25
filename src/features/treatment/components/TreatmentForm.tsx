import { StyleSheet, View } from 'react-native';

import {
  dictationFieldProps,
  type FieldDictation,
} from '../../../components/ui/TextField/dictation';
import { TextField } from '../../../components/ui/TextField/TextField';
import { t } from '../../../i18n';
import { spacing } from '../../../theme';

import {
  TreatmentWithdrawalPreview,
  type TreatmentWithdrawalPreviewValue,
} from './TreatmentWithdrawalPreview';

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
  preview: TreatmentWithdrawalPreviewValue | null;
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
      {preview ? <TreatmentWithdrawalPreview preview={preview} /> : null}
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
});
