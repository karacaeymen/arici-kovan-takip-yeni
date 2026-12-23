import { StyleSheet, Text, View } from 'react-native';

import { t } from '../../../i18n';
import { colors, radius, spacing, typography } from '../../../theme';

// Toplu denetimin ilerlemesi (TODO.md T3.2): kaç kovanın bittiği (denetlenen + atlanan).

export interface SessionProgressBarProps {
  done: number;
  total: number;
}

export function SessionProgressBar({ done, total }: SessionProgressBarProps) {
  const ratio = total === 0 ? 0 : Math.min(done / total, 1);
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('inspection.session.progress', { done, total })}
      accessibilityValue={{ min: 0, max: total, now: done }}
      style={styles.root}
    >
      <Text style={styles.label}>{t('inspection.session.progress', { done, total })}</Text>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${ratio * 100}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.xs },
  label: { ...typography.captionStrong, color: colors.textMuted },
  track: {
    height: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceAlt,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: radius.full, backgroundColor: colors.primary },
});
