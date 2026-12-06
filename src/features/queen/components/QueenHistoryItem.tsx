import { StyleSheet, Text, View } from 'react-native';

import { t } from '../../../i18n';
import { formatCalendarDate } from '../../../lib/format';
import { colors, radius, shadows, spacing, typography } from '../../../theme';

import { QueenBadge, type QueenBadgeColor } from './QueenBadge';

// Önceki kraliçelerin satırı (TODO.md T2.5): disk, doğum yılı ve renk, kovanda kaldığı dönem ve
// ayrılış nedeni. Veri `useQueenHistory`'deki hesaplanmış özetle aynı biçimdedir.

export type QueenOriginValue = 'own_rearing' | 'purchased' | 'swarm' | 'unknown';
export type QueenEndReasonValue = 'replaced' | 'died' | 'swarmed' | 'unknown';

/** Bir kraliçe kaydı ve ondan hesaplanan renk, kısa yıl ve yaş. */
export interface QueenItemData {
  color: QueenBadgeColor | null;
  yearColor: QueenBadgeColor | null;
  yearLabel: string | null;
  ageYears: number | null;
  queen: {
    id: string;
    birthYear: number | null;
    isMarked: boolean;
    origin: QueenOriginValue;
    introducedOn: string;
    endedOn: string | null;
    endReason: QueenEndReasonValue | null;
    notes: string | null;
  };
}

/** "2025 doğumlu · Mavi" ya da "Doğum yılı bilinmiyor". */
export function queenBornText({ queen, yearColor }: QueenItemData): string {
  if (queen.birthYear === null || yearColor === null) return t('queen.summary.bornUnknown');
  return t('queen.summary.born', { year: queen.birthYear, color: t(`queen.color.${yearColor}`) });
}

export function QueenHistoryItem({ data }: { data: QueenItemData }) {
  const { queen } = data;
  const period = queen.endedOn
    ? t('queen.summary.period', {
        from: formatCalendarDate(queen.introducedOn),
        to: formatCalendarDate(queen.endedOn),
        reason: t(`queen.endReason.${queen.endReason ?? 'unknown'}`),
      })
    : t('queen.summary.introduced', { date: formatCalendarDate(queen.introducedOn) });
  return (
    <View style={styles.row}>
      <QueenBadge color={data.color} yearLabel={data.yearLabel} birthYear={queen.birthYear} />
      <View style={styles.texts}>
        <Text style={styles.title}>{queenBornText(data)}</Text>
        <Text style={styles.subtitle}>{period}</Text>
        {queen.notes ? <Text style={styles.subtitle}>{queen.notes}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...shadows.card,
  },
  texts: { flex: 1, gap: 2 },
  title: { ...typography.bodyStrong, color: colors.text },
  subtitle: { ...typography.caption, color: colors.textMuted },
});
