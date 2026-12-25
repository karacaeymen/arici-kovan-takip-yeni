import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';

import { t } from '../../../i18n';
import { colors, radius, spacing, typography } from '../../../theme';

// Arınma önizlemesi (TODO.md T3.3): bal hasadının yapılmaması gereken son gün ya da "arınma yok".
// İlaçlama formunda da bitiş ekranında da aynı kutu.

export type TreatmentWithdrawalPreviewValue = { kind: 'none' } | { kind: 'until'; date: string };

export function TreatmentWithdrawalPreview({
  preview,
}: {
  preview: TreatmentWithdrawalPreviewValue;
}) {
  return (
    <View style={styles.preview} accessible accessibilityLiveRegion="polite">
      <MaterialCommunityIcons
        name={preview.kind === 'none' ? 'check-circle-outline' : 'calendar-alert'}
        size={24}
        color={preview.kind === 'none' ? colors.success : colors.warning}
      />
      <Text style={styles.previewText}>
        {preview.kind === 'none'
          ? t('treatment.preview.none')
          : t('treatment.preview.until', { date: preview.date })}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  previewText: { ...typography.bodyStrong, color: colors.text, flex: 1 },
});
