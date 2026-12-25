import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../../components/ui/Button/Button';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';
import { csvExportTexts } from '../components/csvExportTexts';
import { ExportFilterForm } from '../components/ExportFilterForm';
import { ExportStatusMessage } from '../components/ExportStatusMessage';
import { useDataExport } from '../hooks/useDataExport';

/** Ekran başlığı (rota düzeni `i18n`'i import edemediği için buradan verilir). */
export const exportDataTitle = () => t('settings.export.title');

/**
 * Verileri dışa aktar (TODO.md T6.6): veri kümesi, arılık ve tarih aralığı seçilir; süzgece uyan
 * kayıt sayısı önizlenir, "CSV oluştur ve paylaş" dosyayı yazıp paylaşım penceresini açar
 * (WhatsApp, Drive, e-posta). Telefondaki kayıtlardan çalışır, internet gerekmez.
 */
export function ExportDataScreen() {
  const insets = useSafeAreaInsets();
  const data = useDataExport();

  if (!data.loaded) return <View style={styles.screen} />;
  const exporting = data.status === 'exporting';
  const failed = data.status === 'failed';
  // Sütun başlıkları ve kodların adları çeviriden; servis `i18n` bilmez.
  const exportCsv = () => void data.exportCsv(csvExportTexts());

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.intro}>{t('settings.export.intro')}</Text>
        <ExportFilterForm
          values={data.values}
          errors={data.errors}
          apiaries={data.apiaries}
          counts={data.counts}
          onChange={data.change}
          disabled={exporting}
        />
      </ScrollView>
      <View style={[styles.dock, { paddingBottom: insets.bottom + spacing.screen }]}>
        <ExportStatusMessage status={data.status} count={data.selectedCount} result={data.result} />
        <Button
          label={failed ? t('common.retry') : t('settings.export.export')}
          icon="file-delimited-outline"
          onPress={exportCsv}
          loading={exporting}
          disabled={data.selectedCount === 0}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  content: { padding: spacing.screen, gap: spacing.xl },
  intro: { ...typography.body, color: colors.textMuted },
  dock: {
    gap: spacing.md,
    padding: spacing.screen,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
});
