import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';

import { Card } from '../../../components/ui/Card/Card';
import { Hexagon } from '../../../components/ui/Hexagon/Hexagon';
import { t } from '../../../i18n';
import { formatCalendarDate } from '../../../lib/format';
import { colors, radius, spacing, typography } from '../../../theme';

import { QueenDisc, type QueenDiscColor } from './QueenDisc';

// Kovan detayının özet kartı (TODO.md T3.6): büyük numara plakası, ad, arılık, durum etiketi;
// şu anki kraliçe (disk ve yaş), son denetim ve süren arınma uyarısı.

export type HiveOverviewStatus = 'active' | 'dead' | 'sold' | 'merged';

export interface HiveOverviewCardProps {
  number: number;
  name: string | null;
  apiaryName: string | null;
  status: HiveOverviewStatus;
  queen: {
    color: QueenDiscColor | null;
    yearLabel: string | null;
    birthYear: number | null;
    ageYears: number | null;
  } | null;
  /** Son denetimin günü (`YYYY-MM-DD`); denetim yoksa `null`. */
  lastInspectionOn: string | null;
  /** Arınma sürüyorsa ilaç ve arınmanın son günü. */
  withdrawal: { product: string; endsOn: string | null; ongoing: boolean } | null;
}

export function HiveOverviewCard(props: HiveOverviewCardProps) {
  const { queen, withdrawal } = props;
  const queenText =
    queen === null
      ? t('hive.detail.queenNone')
      : [
          queen.birthYear === null
            ? t('hive.detail.queenBornUnknown')
            : t('hive.detail.queenBorn', { year: queen.birthYear }),
          queen.ageYears === null
            ? null
            : queen.ageYears === 0
              ? t('hive.detail.queenAgeNew')
              : t('hive.detail.queenAge', { age: queen.ageYears }),
        ]
          .filter(Boolean)
          .join(' · ');
  return (
    <Card>
      <View style={styles.top}>
        <Hexagon
          size={72}
          height={82}
          fill={props.status === 'active' ? 'honey' : colors.emptyCell}
        >
          <Text style={styles.plateLabel}>{t('hive.detail.plateLabel')}</Text>
          <Text style={styles.number}>{props.number}</Text>
        </Hexagon>
        <View style={styles.titles}>
          {props.name ? <Text style={styles.name}>{props.name}</Text> : null}
          {props.apiaryName ? <Text style={styles.muted}>{props.apiaryName}</Text> : null}
          <View style={[styles.tag, TAG[props.status]]}>
            <Text style={[styles.tagText, TAG_TEXT[props.status]]}>
              {t(`hive.status.${props.status}`)}
            </Text>
          </View>
        </View>
      </View>
      <View style={styles.line}>
        {queen ? <QueenDisc color={queen.color} yearLabel={queen.yearLabel} /> : null}
        <Text style={styles.body}>{queenText}</Text>
      </View>
      <Text style={styles.body}>
        {props.lastInspectionOn
          ? t('hive.detail.lastInspection', { date: formatCalendarDate(props.lastInspectionOn) })
          : t('hive.detail.lastInspectionNone')}
      </Text>
      {withdrawal ? (
        <View accessibilityRole="alert" style={styles.warning}>
          <MaterialCommunityIcons name="alert-outline" size={24} color={colors.warning} />
          <Text style={styles.warningText}>
            {withdrawal.ongoing || withdrawal.endsOn === null
              ? t('hive.detail.withdrawalOngoing', { product: withdrawal.product })
              : t('hive.detail.withdrawalUntil', {
                  product: withdrawal.product,
                  date: formatCalendarDate(withdrawal.endsOn),
                })}
          </Text>
        </View>
      ) : null}
    </Card>
  );
}

/** Durum etiketi: kovan listesindeki kartla aynı renkler (renk + yazı birlikte). */
const TAG = {
  active: { backgroundColor: colors.success },
  dead: { backgroundColor: colors.dangerBackground },
  sold: { backgroundColor: colors.surfaceAlt },
  merged: { backgroundColor: colors.surfaceAlt },
} as const;
const TAG_TEXT = {
  active: { color: colors.onSecondary },
  dead: { color: colors.dangerPressed },
  sold: { color: colors.textMuted },
  merged: { color: colors.textMuted },
} as const;

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  plateLabel: { ...typography.label, fontSize: 12, lineHeight: 14, color: colors.onHoneySoft },
  number: { ...typography.title, fontVariant: ['tabular-nums'], color: colors.text },
  titles: { flex: 1, minWidth: 0, gap: spacing.xs, alignItems: 'flex-start' },
  name: { ...typography.subtitle, color: colors.text },
  muted: { ...typography.body, color: colors.textMuted },
  tag: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.full },
  tagText: { ...typography.label },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  body: { ...typography.body, flexShrink: 1, color: colors.text },
  warning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.warningBackground,
  },
  warningText: { ...typography.bodyStrong, flex: 1, color: colors.warning },
});
