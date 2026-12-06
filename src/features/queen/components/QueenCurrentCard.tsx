import { StyleSheet, Text, View } from 'react-native';

import { BottomSheet } from '../../../components/ui/BottomSheet/BottomSheet';
import { Button } from '../../../components/ui/Button/Button';
import { Card } from '../../../components/ui/Card/Card';
import { EmptyState } from '../../../components/ui/EmptyState/EmptyState';
import { t } from '../../../i18n';
import { formatCalendarDate } from '../../../lib/format';
import { colors, spacing, typography } from '../../../theme';

import { QueenBadge } from './QueenBadge';
import { type QueenEndReasonValue, queenBornText, type QueenItemData } from './QueenHistoryItem';

// Şu anki kraliçe kartı (TODO.md T2.5): büyük disk, yaş, kaynak ve işaret; "Kraliçe değiştir"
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
  const details = [
    current.ageYears === null
      ? null
      : current.ageYears === 0
        ? t('queen.summary.ageNew')
        : t('queen.summary.age', { age: current.ageYears }),
    t(`queen.origin.${queen.origin}`),
    queen.isMarked ? t('queen.summary.marked') : t('queen.summary.unmarked'),
  ].filter((part): part is string => part !== null);

  return (
    <View style={styles.container}>
      <Card>
        <View style={styles.row}>
          <QueenBadge
            size="lg"
            color={current.color}
            yearLabel={current.yearLabel}
            birthYear={queen.birthYear}
          />
          <View style={styles.texts}>
            <Text style={styles.title}>{queenBornText(current)}</Text>
            <Text style={styles.detail}>{details.join(' · ')}</Text>
            <Text style={styles.detail}>
              {t('queen.summary.introduced', { date: formatCalendarDate(queen.introducedOn) })}
            </Text>
          </View>
        </View>
        {queen.notes ? <Text style={styles.notes}>{queen.notes}</Text> : null}
      </Card>
      <Button icon="crown-outline" label={t('queen.current.replace')} onPress={props.onAdd} />
      <Button variant="secondary" label={t('queen.current.end')} onPress={props.onOpenEnd} />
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
  container: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  texts: { flex: 1, gap: 2 },
  title: { ...typography.bodyStrong, color: colors.text },
  detail: { ...typography.caption, color: colors.textMuted },
  notes: { ...typography.body, color: colors.text, marginTop: spacing.sm },
  error: { ...typography.captionStrong, color: colors.danger },
});
