import { t } from '../../../../i18n';

import { TimelineEntry } from './TimelineEntry';

// Zaman çizelgesinde taşıma (TODO.md T3.6): hangi arılıktan hangisine.

export interface RelocationTimelineItemProps {
  date: string;
  record: { notes: string | null };
  /** Arılık silinmişse `null`. */
  fromName: string | null;
  toName: string | null;
}

export function RelocationTimelineItem({
  date,
  record,
  fromName,
  toName,
}: RelocationTimelineItemProps) {
  const unknown = t('hive.timeline.relocation.unknownApiary');
  return (
    <TimelineEntry
      icon="truck-outline"
      title={t('hive.timeline.relocation.title')}
      date={date}
      details={[
        t('hive.timeline.relocation.route', { from: fromName ?? unknown, to: toName ?? unknown }),
      ]}
      notes={record.notes}
    />
  );
}
