import { StyleSheet, Text, View } from 'react-native';

import { TextField } from '../../../components/ui/TextField/TextField';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';
import type { ExportDatasetValue } from './csvExportTexts';
import { ExportApiaryPicker, type ExportApiaryOption } from './ExportApiaryPicker';
import { ExportDatasetPicker } from './ExportDatasetPicker';

// Dışa aktarma süzgeci (TODO.md T6.6): veri kümesi, arılık ve isteğe bağlı tarih aralığı
// (GG.AA.YYYY, sınırlar dahil). Değerler, hatalar ve sayılar `useDataExport`'tan props ile gelir;
// tarihlerin çevrilmesi ve doğrulanması serviste.

export interface ExportFilterValues {
  dataset: ExportDatasetValue;
  apiaryId: string | null;
  from: string;
  to: string;
}

export interface ExportFilterFormProps {
  values: ExportFilterValues;
  errors: { from?: 'invalid'; to?: 'invalid' | 'before_start' };
  apiaries: readonly ExportApiaryOption[];
  counts: Record<ExportDatasetValue, number> | null;
  onChange: (patch: Partial<ExportFilterValues>) => void;
  /** Dosya hazırlanırken süzgeç değiştirilemez. */
  disabled?: boolean;
}

export function ExportFilterForm({
  values,
  errors,
  apiaries,
  counts,
  onChange,
  disabled,
}: ExportFilterFormProps) {
  return (
    <View style={styles.container}>
      <ExportDatasetPicker
        value={values.dataset}
        counts={counts}
        onChange={(dataset) => onChange({ dataset })}
        disabled={disabled}
      />
      <ExportApiaryPicker
        options={apiaries}
        value={values.apiaryId}
        onChange={(apiaryId) => onChange({ apiaryId })}
        disabled={disabled}
      />
      <View style={styles.dates}>
        <Text style={styles.label}>{t('settings.export.dateRange')}</Text>
        <TextField
          label={t('settings.export.from')}
          hint={t('settings.export.dateHint')}
          value={values.from}
          onChangeText={(from) => onChange({ from })}
          error={errors.from ? t(`settings.export.errors.from_${errors.from}`) : null}
          editable={!disabled}
          keyboardType="numbers-and-punctuation"
          maxLength={10}
        />
        <TextField
          label={t('settings.export.to')}
          hint={t('settings.export.dateHint')}
          value={values.to}
          onChangeText={(to) => onChange({ to })}
          error={errors.to ? t(`settings.export.errors.to_${errors.to}`) : null}
          editable={!disabled}
          keyboardType="numbers-and-punctuation"
          maxLength={10}
        />
        {values.dataset === 'hives' ? (
          <Text style={styles.note}>{t('settings.export.hivesNoDates')}</Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xl },
  dates: { gap: spacing.md },
  label: { ...typography.bodyStrong, color: colors.text },
  note: { ...typography.body, color: colors.textMuted },
});
