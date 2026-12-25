import { StyleSheet, Text, View } from 'react-native';

import { TextField } from '../../../components/ui/TextField/TextField';
import { t } from '../../../i18n';
import { formatCalendarDate } from '../../../lib/format';
import { colors, spacing, typography } from '../../../theme';

import {
  TreatmentWithdrawalPreview,
  type TreatmentWithdrawalPreviewValue,
} from './TreatmentWithdrawalPreview';

// Süren ilaçlamanın bitiş formu (TODO.md T3.3): üstte ilaç ve başlangıç günü, altında bitiş günü
// alanı ve arınma önizlemesi. Değerler, hata türü ve önizleme `useTreatmentEnd`'den props ile gelir.

export interface TreatmentEndFormProps {
  /** Listedeki ürünün adı ya da elle yazılan ad. */
  productName: string;
  /** `YYYY-MM-DD`. */
  startedOn: string;
  /** `GG.AA.YYYY`. */
  endedOn: string;
  error?: 'required' | 'invalid' | 'future' | 'before_start';
  /** Arınma önizlemesi; bitiş günü geçersizse `null`. */
  preview: TreatmentWithdrawalPreviewValue | null;
  onEndedOnChange: (endedOn: string) => void;
}

export function TreatmentEndForm({
  productName,
  startedOn,
  endedOn,
  error,
  preview,
  onEndedOnChange,
}: TreatmentEndFormProps) {
  return (
    <View style={styles.container}>
      <View style={styles.intro}>
        <Text accessibilityRole="header" style={styles.product}>
          {productName}
        </Text>
        <Text style={styles.started}>
          {t('treatment.end.startedOn', { date: formatCalendarDate(startedOn) })}
        </Text>
        <Text style={styles.muted}>{t('treatment.end.intro')}</Text>
      </View>
      <TextField
        label={t('treatment.end.endedOn')}
        hint={t('treatment.dateHint')}
        value={endedOn}
        onChangeText={onEndedOnChange}
        error={error ? t(`treatment.errors.endedOn_${error}`) : null}
        keyboardType="numbers-and-punctuation"
        maxLength={10}
      />
      {preview ? <TreatmentWithdrawalPreview preview={preview} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xl },
  intro: { gap: spacing.xs },
  product: { ...typography.title, color: colors.text },
  started: { ...typography.bodyStrong, color: colors.text },
  muted: { ...typography.body, color: colors.textMuted },
});
