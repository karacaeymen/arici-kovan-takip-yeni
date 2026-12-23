import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../../components/ui/Button/Button';
import { t } from '../../../i18n';
import { colors, spacing, typography } from '../../../theme';

// Toplu denetimde kovanlar arası geçiş (TODO.md T3.2): önceki/sonraki, atla ve QR ile kovan seç.

export interface SessionHiveNavigatorProps {
  number: number;
  position: number;
  total: number;
  /** Kovan bu oturumda denetlendi ya da atlandıysa. */
  status: 'inspected' | 'skipped' | null;
  onPrevious: () => void;
  onNext: () => void;
  onSkip: () => void;
  onScan: () => void;
}

export function SessionHiveNavigator(props: SessionHiveNavigatorProps) {
  const { number, position, total, status } = props;
  return (
    <View style={styles.root}>
      <View style={styles.titleRow}>
        <Text accessibilityRole="header" style={styles.title}>
          {t('inspection.hive', { number })}
        </Text>
        <Text style={styles.position}>{t('inspection.session.position', { position, total })}</Text>
      </View>
      {status ? (
        <Text style={styles.status}>{t(`inspection.session.status.${status}`)}</Text>
      ) : null}
      <View style={styles.row}>
        <View style={styles.cell}>
          <Button
            variant="secondary"
            icon="chevron-left"
            label={t('inspection.session.previous')}
            onPress={props.onPrevious}
            disabled={position <= 1}
          />
        </View>
        <View style={styles.cell}>
          <Button
            variant="secondary"
            icon="chevron-right"
            label={t('inspection.session.next')}
            onPress={props.onNext}
            disabled={position >= total}
          />
        </View>
      </View>
      <View style={styles.row}>
        <View style={styles.cell}>
          <Button
            variant="text"
            icon="skip-next-outline"
            label={t('inspection.session.skip')}
            onPress={props.onSkip}
          />
        </View>
        <View style={styles.cell}>
          <Button
            variant="text"
            icon="qrcode-scan"
            label={t('inspection.session.scan')}
            onPress={props.onScan}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.md },
  titleRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  title: { ...typography.title, color: colors.text },
  position: { ...typography.number, color: colors.textMuted },
  status: { ...typography.captionStrong, color: colors.success },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  cell: { flexGrow: 1, flexBasis: 140 },
});
