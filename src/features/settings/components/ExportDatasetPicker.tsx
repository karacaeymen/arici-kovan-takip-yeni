import { StyleSheet, Text, View } from 'react-native';

import { Chip } from '../../../components/ui/Chip/Chip';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';
import { datasetLabel, EXPORT_DATASETS, type ExportDatasetValue } from './csvExportTexts';

// Dışa aktarılacak veri kümesi (TODO.md T6.6): beş çip, iki sütunda; süzgece uyan kayıt sayısı
// biliniyorsa adın yanında yazar. Her veri kümesi ayrı dosyadır (paylaşım penceresi tek dosya alır).

export interface ExportDatasetPickerProps {
  value: ExportDatasetValue;
  /** Veri kümesi başına kayıt sayısı; tarih hatalıyken `null` (yalnızca ad görünür). */
  counts: Record<ExportDatasetValue, number> | null;
  onChange: (dataset: ExportDatasetValue) => void;
  disabled?: boolean;
}

export function ExportDatasetPicker({
  value,
  counts,
  onChange,
  disabled,
}: ExportDatasetPickerProps) {
  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.label}>
        {t('settings.export.dataset')}
      </Text>
      <View style={styles.chips}>
        {EXPORT_DATASETS.map((dataset) => (
          <View key={dataset} style={styles.chip}>
            <Chip
              label={
                counts
                  ? t('settings.export.datasetChip', {
                      label: datasetLabel(dataset),
                      count: counts[dataset],
                    })
                  : datasetLabel(dataset)
              }
              selected={dataset === value}
              onPress={() => onChange(dataset)}
              disabled={disabled}
            />
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  label: { ...typography.bodyStrong, color: colors.text },
  // İki sütunlu çip ızgarası (bkz. HiveFilterBar): eldivenle geniş dokunma alanı.
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { flexBasis: '47%', flexGrow: 1 },
});
