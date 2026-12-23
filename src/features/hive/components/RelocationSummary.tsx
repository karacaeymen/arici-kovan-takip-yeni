import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';

import { t } from '../../../i18n';
import { colors, radius, spacing, typography } from '../../../theme';

// Taşıma özeti (TODO.md T2.6): kaç kovanın, hangi numaraların ve şu an hangi arılıktan taşınacağı.
// Çok kovan seçildiyse numaralar kısaltılır ("No. 1, 2, 3 ve 12 kovan daha").

const SHOWN_NUMBERS = 8;

export interface RelocationSummaryProps {
  numbers: readonly number[];
  fromNames: readonly string[];
}

export function RelocationSummary({ numbers, fromNames }: RelocationSummaryProps) {
  const shown = numbers.slice(0, SHOWN_NUMBERS).join(', ');
  const rest = numbers.length - SHOWN_NUMBERS;
  const list =
    rest > 0
      ? t('hive.relocate.numbersMore', { numbers: shown, count: rest })
      : t('hive.relocate.numbers', { numbers: shown });
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <MaterialCommunityIcons name="truck-outline" size={26} color={colors.secondary} />
        <Text accessibilityRole="header" style={styles.count}>
          {t('hive.relocate.count', { count: numbers.length })}
        </Text>
      </View>
      {numbers.length > 0 ? <Text style={styles.numbers}>{list}</Text> : null}
      {fromNames.length > 0 ? (
        <Text style={styles.from}>{t('hive.relocate.from', { names: fromNames.join(', ') })}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.xs,
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  count: { ...typography.subtitle, color: colors.text },
  numbers: { ...typography.body, color: colors.text },
  from: { ...typography.body, color: colors.textMuted },
});
