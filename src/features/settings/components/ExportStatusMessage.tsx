import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import type { IconName } from '../../../components/ui/Button/Button';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';

// Dışa aktarma düğmesinin üstündeki tek satır (TODO.md T6.6): hazırlanıyor, hata, bitti, kayıt yok
// ya da süzgece uyan kayıt sayısı (önizleme). Renk tek başına anlam taşımasın diye ikonlu.

export type ExportStatusValue = 'idle' | 'exporting' | 'done' | 'empty' | 'failed';

export interface ExportStatusMessageProps {
  status: ExportStatusValue;
  /** Seçili veri kümesinde süzgece uyan kayıt; bilinmiyorsa `null` (satır gösterilmez). */
  count: number | null;
  result: { fileName: string; rowCount: number } | null;
}

function content({
  status,
  count,
  result,
}: ExportStatusMessageProps): { icon: IconName; color: string; text: string } | null {
  if (status === 'failed') {
    return { icon: 'alert-circle', color: colors.danger, text: t('settings.export.failed') };
  }
  if (status === 'done' && result) {
    return {
      icon: 'check-circle-outline',
      color: colors.success,
      text: t('settings.export.done', { count: result.rowCount, fileName: result.fileName }),
    };
  }
  if (status === 'empty' || count === 0) {
    return { icon: 'information-outline', color: colors.warning, text: t('settings.export.empty') };
  }
  if (count === null) return null;
  return {
    icon: 'file-delimited-outline',
    color: colors.secondary,
    text: t('settings.export.preview', { count }),
  };
}

export function ExportStatusMessage(props: ExportStatusMessageProps) {
  if (props.status === 'exporting') {
    return (
      <View style={styles.row} accessible accessibilityLiveRegion="polite">
        <ActivityIndicator color={colors.secondary} />
        <Text style={styles.text}>{t('settings.export.exporting')}</Text>
      </View>
    );
  }
  const message = content(props);
  if (!message) return null;
  const alert = props.status === 'failed';
  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole={alert ? 'alert' : undefined}
      accessibilityLiveRegion="polite"
    >
      <MaterialCommunityIcons name={message.icon} size={24} color={message.color} />
      <Text style={[styles.text, alert && styles.error]}>{message.text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  text: { ...typography.bodyStrong, color: colors.text, flex: 1 },
  error: { color: colors.danger },
});
