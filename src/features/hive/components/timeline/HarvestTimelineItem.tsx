import { t } from '../../../../i18n';
import { formatDecimal } from '../../../../lib/format';

import { TimelineEntry } from './TimelineEntry';

// Zaman çizelgesinde bal sağımı (TODO.md T3.6): çerçeve ve kilo; arınma uyarısına rağmen
// girilen kayıt turuncu simgeyle ve yazıyla işaretlenir.

export interface HarvestTimelineRecord {
  frameCount: number | null;
  weightKg: number | null;
  withdrawalWarningAcknowledged: boolean;
  notes: string | null;
}

export interface HarvestTimelineItemProps {
  date: string;
  record: HarvestTimelineRecord;
}

export function HarvestTimelineItem({ date, record }: HarvestTimelineItemProps) {
  const amount = [
    record.frameCount !== null && t('hive.timeline.harvest.frames', { count: record.frameCount }),
    record.weightKg !== null &&
      t('hive.timeline.harvest.weight', { weight: formatDecimal(record.weightKg) }),
  ].filter(Boolean);
  return (
    <TimelineEntry
      icon="beehive-outline"
      title={t('hive.timeline.harvest.title')}
      date={date}
      tone={record.withdrawalWarningAcknowledged ? 'warning' : 'default'}
      details={[
        amount.join(' · '),
        record.withdrawalWarningAcknowledged && t('hive.timeline.harvest.acknowledged'),
      ]}
      notes={record.notes}
    />
  );
}
