import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';

import { BottomSheet } from '../../../components/ui/BottomSheet/BottomSheet';
import { Button, type IconName } from '../../../components/ui/Button/Button';
import { Card } from '../../../components/ui/Card/Card';
import { EmptyState } from '../../../components/ui/EmptyState/EmptyState';
import { t } from '../../../i18n';
import { formatCalendarDate } from '../../../lib/format';
import { colors, spacing, typography } from '../../../theme';

import { QueenCrest } from './QueenCrest';
import { type QueenEndReasonValue, queenBornText, type QueenItemData } from './QueenHistoryItem';

// Şu anki kraliçe kartı (TODO.md T2.5; tasarım v5): altıgen içinde taçlı büyük disk ve yaş, altında ikonlu satırlar
// (işaret, kaynak, veriliş günü); "Kraliçe değiştir"
// ve "Kraliçe yok" (öldü / oğul verdi) eylemleri. Kraliçe yoksa boş durum ve "Kraliçe ekle".

/** Kraliçe yenisi verilmeden kapatılırken seçilebilen nedenler. */
const END_REASONS: readonly QueenEndReasonValue[] = ['died', 'swarmed', 'unknown'];

export interface QueenCurrentCardProps {
  current: QueenItemData | null;
  endSheetVisible: boolean;
  failed: boolean;
  /** Yeni kraliçe formunu açar (kraliçe varsa değiştirme olur). */
  onAdd: () => void;
  onOpenEnd: () => void;
  onCloseEnd: () => void;
  onEnd: (reason: QueenEndReasonValue) => void;
}

export function QueenCurrentCard(props: QueenCurrentCardProps) {
  const { current } = props;
  if (!current) {
    return (
      <View style={styles.container}>
        <EmptyState
          icon="crown-outline"
          title={t('queen.current.emptyTitle')}
          message={t('queen.current.emptyMessage')}
        />
        <Button icon="plus" label={t('queen.current.add')} onPress={props.onAdd} />
      </View>
    );
  }

  const { queen } = current;
  const age =
    current.ageYears === null
      ? null
      : current.ageYears === 0
        ? t('queen.summary.ageNew')
        : t('queen.summary.age', { age: current.ageYears });
  const facts: { icon: IconName; text: string }[] = [
    {
      icon: queen.isMarked ? 'check-decagram-outline' : 'decagram-outline',
      text: queen.isMarked ? t('queen.summary.marked') : t('queen.summary.unmarked'),
    },
    { icon: 'shopping-outline', text: t(`queen.origin.${queen.origin}`) },
    {
      icon: 'calendar-check-outline',
      text: t('queen.summary.introduced', { date: formatCalendarDate(queen.introducedOn) }),
    },
  ];

  return (
    <View style={styles.container}>
      <Card>
        <View style={styles.row}>
          <QueenCrest
            color={current.color}
            yearLabel={current.yearLabel}
            birthYear={queen.birthYear}
          />
          <View style={styles.texts}>
            <Text style={styles.title}>{age ?? queenBornText(current)}</Text>
            {age ? <Text style={styles.detail}>{queenBornText(current)}</Text> : null}
          </View>
        </View>
        <View style={styles.divider} />
        {facts.map((fact) => (
          <View key={fact.icon} style={styles.fact}>
            <MaterialCommunityIcons name={fact.icon} size={22} color={colors.secondary} />
            <Text style={styles.factText}>{fact.text}</Text>
          </View>
        ))}
        {queen.notes ? <Text style={styles.notes}>{queen.notes}</Text> : null}
      </Card>
      <Button icon="swap-horizontal" label={t('queen.current.replace')} onPress={props.onAdd} />
      <Button
        variant="danger"
        icon="close-circle-outline"
        label={t('queen.current.end')}
        onPress={props.onOpenEnd}
      />
      <BottomSheet
        visible={props.endSheetVisible}
        onClose={props.onCloseEnd}
        title={t('queen.current.endSheetTitle')}
      >
        {props.failed ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {t('queen.current.endFailed')}
          </Text>
        ) : null}
        {END_REASONS.map((reason) => (
          <Button
            key={reason}
            variant="secondary"
            label={t(`queen.endReason.${reason}`)}
            onPress={() => props.onEnd(reason)}
          />
        ))}
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  texts: { flex: 1, gap: 2 },
  title: { ...typography.heading, fontSize: 26, lineHeight: 30, color: colors.text },
  detail: { ...typography.body, color: colors.textMuted },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.xs },
  fact: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  factText: { ...typography.body, flex: 1, color: colors.text },
  notes: { ...typography.body, color: colors.text, marginTop: spacing.sm },
  error: { ...typography.captionStrong, color: colors.danger },
});
