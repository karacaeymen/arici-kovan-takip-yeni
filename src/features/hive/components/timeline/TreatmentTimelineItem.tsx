import { Button } from '../../../../components/ui/Button/Button';
import { t } from '../../../../i18n';
import { formatCalendarDate } from '../../../../lib/format';

import { TimelineEntry } from './TimelineEntry';

// Zaman çizelgesinde ilaçlama (TODO.md T3.6): ilaç, uygulama aralığı, doz ve arınmanın son günü.
// Süren ilaçlamada (bitiş günü yok) altında "Bitiş tarihini gir" düğmesi durur (T3.3); ekran açar.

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
  /** Süren ilaçlamanın bitiş ekranını açar; verilmezse düğme gösterilmez. */
  onEnterEnd?: () => void;
}

export function TreatmentTimelineItem({
  date,
  record,
  withdrawalEndsOn,
  onEnterEnd,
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
      footer={
        record.endedOn === null && onEnterEnd ? (
          <Button
            variant="secondary"
            icon="calendar-check"
            label={t('hive.timeline.treatment.enterEnd')}
            onPress={onEnterEnd}
          />
        ) : null
      }
    />
  );
}
