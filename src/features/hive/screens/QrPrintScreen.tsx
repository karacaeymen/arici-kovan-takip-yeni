import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../../components/ui/Button/Button';
import { EmptyState } from '../../../components/ui/EmptyState/EmptyState';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';
import { LabelLayoutPicker } from '../components/LabelLayoutPicker';
import { QrLabelPreview } from '../components/QrLabelPreview';
import { useQrPrint } from '../hooks/useQrPrint';

/** Ekran başlığı (rota düzeni `i18n`'i import edemediği için buradan verilir). */
export const qrPrintTitle = () => t('hive.qr.title');

/**
 * QR etiket basma (TODO.md T2.7): seçilen kovanların etiketinin önizlemesi ve boyu; "PDF oluştur"
 * telefonun paylaşım penceresini açar (yazıcı, WhatsApp, Drive…). PDF çizimi serviste.
 */
export function QrPrintScreen({ hiveIds }: { hiveIds: readonly string[] }) {
  const insets = useSafeAreaInsets();
  const print = useQrPrint(hiveIds);

  if (!print.loaded) return <View style={styles.screen} />;
  const first = print.labels[0];
  if (!first) {
    return (
      <View style={[styles.screen, styles.center]}>
        <EmptyState
          icon="beehive-off-outline"
          title={t('hive.qr.missingTitle')}
          message={t('hive.qr.missingMessage')}
        />
      </View>
    );
  }

  const working = print.status === 'working';
  const exportPdf = () =>
    print.exportPdf({ number: t('hive.card.number'), title: t('hive.qr.pdfTitle') });

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.intro}>
          <Text accessibilityRole="header" style={styles.count}>
            {t('hive.qr.count', { count: print.labels.length })}
          </Text>
          <Text style={styles.muted}>{t('hive.qr.intro')}</Text>
        </View>
        <View style={styles.intro}>
          <Text style={styles.label}>{t('hive.qr.preview')}</Text>
          <QrLabelPreview
            svg={print.previewSvg}
            number={first.number}
            caption={first.caption}
            layout={print.layout}
          />
        </View>
        <LabelLayoutPicker value={print.layout} onChange={print.setLayout} disabled={working} />
        <Text style={styles.muted}>{t('hive.qr.pages', { count: print.pageCount })}</Text>
      </ScrollView>
      <View style={[styles.dock, { paddingBottom: insets.bottom + spacing.screen }]}>
        {print.status === 'failed' ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {t('hive.qr.failed')}
          </Text>
        ) : null}
        <Button
          label={t('hive.qr.export')}
          icon="file-pdf-box"
          onPress={exportPdf}
          loading={working}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  center: { justifyContent: 'center' },
  content: { padding: spacing.screen, gap: spacing.xl },
  intro: { gap: spacing.sm },
  count: { ...typography.subtitle, color: colors.text },
  label: { ...typography.captionStrong, color: colors.text },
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
