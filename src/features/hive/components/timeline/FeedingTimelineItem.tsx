import { t } from '../../../../i18n';
import { formatDecimal } from '../../../../lib/format';

import { TimelineEntry } from './TimelineEntry';

// Zaman çizelgesinde besleme (TODO.md T3.6): ne verildiği ve miktarı.

export interface FeedingTimelineRecord {
  feedType: 'sugar_syrup' | 'fondant' | 'pollen_patty' | 'honey' | 'other';
  amount: number;
  unit: 'kg' | 'l';
  notes: string | null;
}

export interface FeedingTimelineItemProps {
  date: string;
  record: FeedingTimelineRecord;
}

export function FeedingTimelineItem({ date, record }: FeedingTimelineItemProps) {
  return (
    <TimelineEntry
      icon="cup-water"
      title={t('hive.timeline.feeding.title')}
      date={date}
      details={[
        t('hive.timeline.feeding.amount', {
          type: t(`feeding.type.${record.feedType}`),
          amount: formatDecimal(record.amount),
          unit: t(`feeding.unit.${record.unit}`),
        }),
      ]}
      notes={record.notes}
    />
  );
}
