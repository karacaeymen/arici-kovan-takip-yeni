import { StyleSheet, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { t } from '../../../i18n';
import { colors, radius, spacing, typography } from '../../../theme';

// Etiket önizlemesi (TODO.md T2.7): basılacak etiketlerden ilkinin kâğıttaki hali; kâğıt gibi
// beyaz zemin, kesik çizgili kenar.

export interface QrLabelPreviewProps {
  /** QR'ın `<svg>` metni; henüz üretilmediyse `null`. */
  svg: string | null;
  number: number;
  caption: string | null;
  layout: 'large' | 'small';
}

export function QrLabelPreview({ svg, number, caption, layout }: QrLabelPreviewProps) {
  const large = layout === 'large';
  const qrSize = large ? 132 : 96;
  return (
    <View
      accessible
      accessibilityLabel={t('hive.qr.previewLabel', { number })}
      style={styles.paper}
    >
      <View style={[styles.qr, { width: qrSize, height: qrSize }]}>
        {svg ? <SvgXml xml={svg} width="100%" height="100%" /> : null}
      </View>
      <View style={styles.texts}>
        <Text style={[styles.number, large ? styles.numberLarge : null]} numberOfLines={1}>
          {t('hive.card.number', { number })}
        </Text>
        {caption ? (
          <Text style={styles.caption} numberOfLines={2}>
            {caption}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const PAPER = colors.surface;
const INK = colors.text;

const styles = StyleSheet.create({
  paper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
    backgroundColor: PAPER,
  },
  qr: { backgroundColor: PAPER },
  texts: { flex: 1, gap: spacing.xs },
  number: { ...typography.subtitle, color: INK },
  numberLarge: { ...typography.title, color: INK },
  caption: { ...typography.caption, color: INK },
});
