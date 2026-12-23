import { StyleSheet, Text, View } from 'react-native';

import { Card } from '../../../components/ui/Card/Card';
import { t } from '../../../i18n';
import { formatDecimal } from '../../../lib/format';
import { colors, spacing, typography } from '../../../theme';

// Toplu denetim özeti (TODO.md T3.2): her kovan sırasıyla, sonucu ve denetimden öne çıkanlar.

export interface SessionSummaryItem {
  hiveId: string;
  number: number;
  status: 'inspected' | 'skipped' | 'pending';
  broodFrames: number | null;
  queenStatus: 'seen' | 'eggs_seen' | 'not_seen' | 'queenless' | null;
  /** Yüz arıdaki akar; hesaplanamıyorsa `null`. */
  varroaRate: number | null;
  /** Dikkat isteyen bulgu (kraliçesiz, yüksek varroa). */
  warning: boolean;
}

export interface SessionSummaryListProps {
  items: SessionSummaryItem[];
  onOpenHive: (hiveId: string) => void;
}

/** Denetimden kısa satırlar (ör. "5 yavrulu", "Kraliçe: Görüldü", "Varroa %2"). */
function detailsOf(item: SessionSummaryItem): string[] {
  const lines: string[] = [];
  if (item.broodFrames !== null) {
    lines.push(t('hive.timeline.inspection.broodFrames', { count: item.broodFrames }));
  }
  if (item.queenStatus) {
    lines.push(
      t('inspection.session.queen', { status: t(`inspection.queen.${item.queenStatus}`) }),
    );
  }
  if (item.varroaRate !== null) {
    lines.push(t('inspection.session.varroa', { rate: formatDecimal(item.varroaRate) }));
  }
  return lines;
}

const STATUS_COLOR = {
  inspected: colors.success,
  skipped: colors.textMuted,
  pending: colors.warning,
} as const;

export function SessionSummaryList({ items, onOpenHive }: SessionSummaryListProps) {
  return (
    <View style={styles.list}>
      {items.map((item) => {
        const status = t(`inspection.session.status.${item.status}`);
        const details = detailsOf(item);
        return (
          <Card
            key={item.hiveId}
            tone={item.warning ? 'warning' : 'default'}
            onPress={() => onOpenHive(item.hiveId)}
            accessibilityLabel={[t('inspection.hive', { number: item.number }), status]
              .concat(details)
              .join(', ')}
          >
            <View style={styles.header}>
              <Text style={styles.number}>{t('inspection.hive', { number: item.number })}</Text>
              <Text style={[styles.status, { color: STATUS_COLOR[item.status] }]}>{status}</Text>
            </View>
            {details.length > 0 ? <Text style={styles.details}>{details.join(' · ')}</Text> : null}
          </Card>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  number: { ...typography.bodyStrong, color: colors.text },
  status: { ...typography.captionStrong },
  details: { ...typography.body, color: colors.textMuted },
});
