import { StyleSheet, Text, View } from 'react-native';

import { SegmentedChoice } from '../../../components/ui/SegmentedChoice/SegmentedChoice';
import {
  dictationFieldProps,
  type FieldDictation,
} from '../../../components/ui/TextField/dictation';
import { TextField } from '../../../components/ui/TextField/TextField';
import { t } from '../../../i18n';
import { formatDecimal } from '../../../lib/format';
import { colors, radius, spacing, typography } from '../../../theme';

import { FeedingTypeSelector, type FeedTypeValue } from './FeedingTypeSelector';

// Besleme formu (TODO.md T3.4): besin, kovan başına miktar ve birim, toplam, gün ve not.
// Değerler, hata türleri ve eylemler `useFeedingForm`'dan props ile gelir.

export type FeedUnitValue = 'kg' | 'l';
const UNITS: readonly FeedUnitValue[] = ['l', 'kg'];

export interface FeedingFormProps {
  values: {
    feedType: FeedTypeValue | null;
    amount: string;
    unit: FeedUnitValue;
    fedOn: string;
    notes: string;
  };
  errors: {
    feedType?: 'required';
    amount?: 'required' | 'invalid';
    fedOn?: 'invalid' | 'future';
    notes?: 'too_long';
  };
  /** Toplam miktar; miktar yazılmamışsa `null`. */
  total: { hiveCount: number; amountPerHive: number; unit: FeedUnitValue; total: number } | null;
  onFeedTypeChange: (value: FeedTypeValue) => void;
  onAmountChange: (value: string) => void;
  onUnitChange: (value: FeedUnitValue) => void;
  onFedOnChange: (value: string) => void;
  onNotesChange: (value: string) => void;
  /** Not alanına sesle yazma; yoksa mikrofon gösterilmez. */
  dictation?: FieldDictation;
}

export function FeedingForm(props: FeedingFormProps) {
  const { values, errors, total } = props;
  return (
    <View style={styles.form}>
      <FeedingTypeSelector
        value={values.feedType}
        error={errors.feedType ?? null}
        onChange={props.onFeedTypeChange}
      />
      <TextField
        label={t('feeding.amount.label')}
        placeholder={t('feeding.amount.placeholder')}
        hint={t('feeding.amount.hint')}
        value={values.amount}
        onChangeText={props.onAmountChange}
        error={errors.amount ? t(`feeding.errors.amount_${errors.amount}`) : null}
        keyboardType="decimal-pad"
        maxLength={7}
      />
      <SegmentedChoice
        label={t('feeding.unit.label')}
        options={UNITS.map((value) => ({ value, label: t(`feeding.unit.${value}`) }))}
        value={values.unit}
        onChange={(value) => value && props.onUnitChange(value)}
      />
      {total ? (
        <View style={styles.total}>
          <Text style={styles.totalText}>
            {t('feeding.total', {
              hives: total.hiveCount,
              amount: formatDecimal(total.amountPerHive),
              unit: t(`feeding.unit.${total.unit}`),
              total: formatDecimal(total.total),
            })}
          </Text>
        </View>
      ) : null}
      <TextField
        label={t('feeding.fedOn.label')}
        hint={t('feeding.fedOn.hint')}
        value={values.fedOn}
        onChangeText={props.onFedOnChange}
        error={errors.fedOn ? t(`feeding.errors.fedOn_${errors.fedOn}`) : null}
        keyboardType="numbers-and-punctuation"
        maxLength={10}
      />
      <TextField
        label={t('feeding.notes.label')}
        placeholder={t('feeding.notes.placeholder')}
        {...dictationFieldProps(props.dictation, t('feeding.notes.hint'))}
        value={values.notes}
        onChangeText={props.onNotesChange}
        error={errors.notes ? t(`feeding.errors.notes_${errors.notes}`) : null}
        autoCapitalize="sentences"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.xl },
  total: {
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  totalText: { ...typography.number, color: colors.text },
});
