import { StyleSheet, Text, View } from 'react-native';

import { SegmentedChoice } from '../../../components/ui/SegmentedChoice/SegmentedChoice';
import { TextField } from '../../../components/ui/TextField/TextField';
import { t } from '../../../i18n';
import { colors, radius, spacing, typography } from '../../../theme';

// Varroa sayımı (TODO.md T3.1): yöntem, sayılan akar ve (yıkama / pudra şekerinde) örnekteki arı.
// Oran ve düzey servisteki saf hesaptan gelir; burada yalnızca gösterilir.

export type VarroaMethodValue = 'alcohol_wash' | 'sugar_roll' | 'sticky_board';
type CountError = 'required' | 'invalid';

const METHODS: readonly VarroaMethodValue[] = ['alcohol_wash', 'sugar_roll', 'sticky_board'];

export interface VarroaCalculatorSectionProps {
  method: VarroaMethodValue | null;
  miteCount: string;
  sampleSize: string;
  errors: { miteCount?: CountError; sampleSize?: CountError };
  /** Hesaplanan oran; hesaplanamıyorsa `null`. */
  summary: { ratePercent: number; level: 'low' | 'moderate' | 'high' } | null;
  onMethodChange: (method: VarroaMethodValue | null) => void;
  onMiteCountChange: (text: string) => void;
  onSampleSizeChange: (text: string) => void;
}

const LEVEL_COLORS = {
  low: { background: colors.successBackground, text: colors.success },
  moderate: { background: colors.warningBackground, text: colors.warning },
  high: { background: colors.dangerBackground, text: colors.danger },
} as const;

const countError = (error?: CountError) => (error ? t(`inspection.errors.count_${error}`) : null);

export function VarroaCalculatorSection(props: VarroaCalculatorSectionProps) {
  const sampled = props.method === 'alcohol_wash' || props.method === 'sugar_roll';
  const level = props.summary ? LEVEL_COLORS[props.summary.level] : null;
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.title}>
        {t('inspection.varroa.title')}
      </Text>
      <SegmentedChoice
        label={t('inspection.varroa.method')}
        options={METHODS.map((value) => ({ value, label: t(`inspection.varroa.${value}`) }))}
        value={props.method}
        onChange={props.onMethodChange}
        allowDeselect
      />
      {props.method ? (
        <TextField
          label={t('inspection.varroa.mites')}
          value={props.miteCount}
          onChangeText={props.onMiteCountChange}
          error={countError(props.errors.miteCount)}
          hint={props.method === 'sticky_board' ? t('inspection.varroa.stickyHint') : undefined}
          keyboardType="number-pad"
          maxLength={5}
        />
      ) : null}
      {sampled ? (
        <TextField
          label={t('inspection.varroa.sample')}
          value={props.sampleSize}
          onChangeText={props.onSampleSizeChange}
          error={countError(props.errors.sampleSize)}
          hint={t('inspection.varroa.sampleHint')}
          keyboardType="number-pad"
          maxLength={5}
        />
      ) : null}
      {props.summary && level ? (
        <View
          accessibilityLiveRegion="polite"
          style={[styles.result, { backgroundColor: level.background }]}
        >
          <Text style={styles.rate}>
            {t('inspection.varroa.rate', {
              rate: props.summary.ratePercent.toLocaleString('tr-TR'),
            })}
          </Text>
          <Text style={[styles.level, { color: level.text }]}>
            {t(`inspection.varroa.level_${props.summary.level}`)}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  title: { ...typography.subtitle, color: colors.text },
  result: { gap: spacing.xs, padding: spacing.md, borderRadius: radius.md },
  rate: { ...typography.bodyStrong, color: colors.text },
  level: { ...typography.captionStrong },
});
