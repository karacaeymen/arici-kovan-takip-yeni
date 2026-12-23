import { t } from '../../../../i18n';

import { QueenDisc, type QueenDiscColor } from '../QueenDisc';

import { TimelineEntry } from './TimelineEntry';

// Zaman çizelgesinde kraliçe (TODO.md T3.6): verilişi (renkli disk, doğum yılı, kaynak) ve
// ayrılışı (neden) ayrı olaylardır; ikisini de bu bileşen `event` ile ayırarak çizer.

export interface QueenTimelineRecord {
  birthYear: number | null;
  origin: 'own_rearing' | 'purchased' | 'swarm' | 'unknown';
  endReason: 'replaced' | 'died' | 'swarmed' | 'unknown' | null;
  notes: string | null;
}

export type QueenTimelineItemProps =
  | {
      event: 'introduced';
      date: string;
      record: QueenTimelineRecord;
      color: QueenDiscColor | null;
      yearLabel: string | null;
    }
  | { event: 'ended'; date: string; record: QueenTimelineRecord };

export function QueenTimelineItem(props: QueenTimelineItemProps) {
  const { record } = props;
  if (props.event === 'ended') {
    return (
      <TimelineEntry
        icon="crown-outline"
        title={t('hive.timeline.queenEnded.title')}
        date={props.date}
        details={[
          record.endReason &&
            t('hive.timeline.queenEnded.reason', {
              reason: t(`queen.endReason.${record.endReason}`),
            }),
        ]}
      />
    );
  }
  return (
    <TimelineEntry
      icon="crown"
      title={t('hive.timeline.queenIntroduced.title')}
      date={props.date}
      leading={<QueenDisc color={props.color} yearLabel={props.yearLabel} />}
      details={[
        record.birthYear === null
          ? t('hive.detail.queenBornUnknown')
          : t('hive.detail.queenBorn', { year: record.birthYear }),
        t('hive.timeline.queenIntroduced.origin', { origin: t(`queen.origin.${record.origin}`) }),
      ]}
      notes={record.notes}
    />
  );
}
