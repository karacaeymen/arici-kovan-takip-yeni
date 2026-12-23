import { t } from '../../../../i18n';
import { formatCalendarDate } from '../../../../lib/format';

import { TimelineEntry } from './TimelineEntry';

// Zaman çizelgesinde ilaçlama (TODO.md T3.6): ilaç, uygulama aralığı, doz ve arınmanın son günü.

export interface TreatmentTimelineRecord {
  productCode: string;
  startedOn: string;
  endedOn: string | null;
  dose: string | null;
  notes: string | null;
}

export interface TreatmentTimelineItemProps {
  date: string;
  record: TreatmentTimelineRecord;
  /** Arınmanın son günü (dahil); arınma yoksa `null`. */
  withdrawalEndsOn: string | null;
}

export function TreatmentTimelineItem({
  date,
  record,
  withdrawalEndsOn,
}: TreatmentTimelineItemProps) {
  const from = formatCalendarDate(record.startedOn);
  return (
    <TimelineEntry
      icon="medical-bag"
      title={t('hive.timeline.treatment.title', { product: record.productCode })}
      date={date}
      details={[
        t('hive.timeline.treatment.period', {
          from,
          to: record.endedOn
            ? formatCalendarDate(record.endedOn)
            : t('hive.timeline.treatment.ongoing'),
        }),
        record.dose && t('hive.timeline.treatment.dose', { dose: record.dose }),
        withdrawalEndsOn
          ? t('hive.timeline.treatment.withdrawal', { date: formatCalendarDate(withdrawalEndsOn) })
          : t('hive.timeline.treatment.noWithdrawal'),
      ]}
      notes={record.notes}
    />
  );
}
