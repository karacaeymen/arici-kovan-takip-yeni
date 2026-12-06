import { StyleSheet, Text, View } from 'react-native';

import { TextField } from '../../../components/ui/TextField/TextField';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';

// Toplu ekleme aralığı (TODO.md T2.3): ilk ve son numara yan yana; altında kaç kovan
// ekleneceği ya da aralığın neden eklenemeyeceği yazar.

type FieldError = 'required' | 'invalid' | 'out_of_range';

export interface BulkHiveRangeInputProps {
  from: string;
  to: string;
  errors: {
    from?: FieldError;
    to?: FieldError;
    range?: 'order' | 'too_many' | 'taken';
    taken?: number[];
  };
  /** Aralık geçerliyse eklenecek kovan sayısı. */
  count: number | null;
  max: number;
  onChangeFrom: (text: string) => void;
  onChangeTo: (text: string) => void;
}

/** Kullanılan numaraların ilk birkaçı ("2, 4, 9 …"). */
const TAKEN_SHOWN = 8;
const listTaken = (taken: number[]) =>
  taken.slice(0, TAKEN_SHOWN).join(', ') + (taken.length > TAKEN_SHOWN ? ' …' : '');

function rangeMessage(errors: BulkHiveRangeInputProps['errors'], max: number): string | null {
  if (errors.range === 'order') return t('hive.errors.range_order');
  if (errors.range === 'too_many') return t('hive.errors.range_too_many', { max });
  if (errors.range === 'taken') {
    return t('hive.errors.range_taken', { numbers: listTaken(errors.taken ?? []) });
  }
  return null;
}

export function BulkHiveRangeInput(props: BulkHiveRangeInputProps) {
  const { errors } = props;
  const rangeError = rangeMessage(errors, props.max);
  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <View style={styles.field}>
          <TextField
            label={t('hive.bulk.from')}
            value={props.from}
            onChangeText={props.onChangeFrom}
            error={errors.from ? t(`hive.errors.number_${errors.from}`) : null}
            keyboardType="number-pad"
            maxLength={5}
          />
        </View>
        <View style={styles.field}>
          <TextField
            label={t('hive.bulk.to')}
            value={props.to}
            onChangeText={props.onChangeTo}
            error={errors.to ? t(`hive.errors.number_${errors.to}`) : null}
            keyboardType="number-pad"
            maxLength={5}
          />
        </View>
      </View>
      {rangeError ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {rangeError}
        </Text>
      ) : props.count !== null ? (
        <Text style={styles.summary}>
          {t('hive.bulk.summary', {
            count: props.count,
            from: props.from.trim(),
            to: props.to.trim(),
          })}
        </Text>
      ) : (
        <Text style={styles.hint}>{t('hive.bulk.hint', { max: props.max })}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  row: { flexDirection: 'row', gap: spacing.md },
  field: { flex: 1 },
  summary: { ...typography.bodyStrong, color: colors.text },
  hint: { ...typography.caption, color: colors.textMuted },
  error: { ...typography.captionStrong, color: colors.danger },
});
