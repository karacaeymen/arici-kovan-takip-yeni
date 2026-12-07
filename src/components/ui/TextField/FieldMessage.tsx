import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography } from '../../../theme';

/** Yazı alanının altındaki satır: hata varsa ikonlu hata, yoksa soluk açıklama. */
export function FieldMessage({ error, hint }: { error?: string | null; hint?: string }) {
  if (error) {
    return (
      <View style={styles.errorRow}>
        <MaterialCommunityIcons name="alert-circle-outline" size={22} color={colors.danger} />
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      </View>
    );
  }
  return hint ? (
    <Text accessibilityLiveRegion="polite" style={styles.hint}>
      {hint}
    </Text>
  ) : null;
}

const styles = StyleSheet.create({
  hint: { ...typography.caption, color: colors.textMuted },
  errorRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  error: { ...typography.captionStrong, flex: 1, color: colors.danger },
});
