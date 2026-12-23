import { t } from '../../../../i18n';

import { TimelineEntry } from './TimelineEntry';

// Zaman çizelgesinde denetim (TODO.md T3.6): çerçeve sayıları, kraliçe durumu, huy ve varroa.

export interface InspectionTimelineRecord {
  beeFrames: number | null;
  broodFrames: number | null;
  honeyFrames: number | null;
  queenStatus: 'seen' | 'eggs_seen' | 'not_seen' | 'queenless' | null;
  temperament: 'calm' | 'nervous' | 'aggressive' | null;
  varroaMiteCount: number | null;
  notes: string | null;
}

export interface InspectionTimelineItemProps {
  date: string;
  record: InspectionTimelineRecord;
}

export function InspectionTimelineItem({ date, record }: InspectionTimelineItemProps) {
  const frames = [
    record.beeFrames !== null &&
      t('hive.timeline.inspection.beeFrames', { count: record.beeFrames }),
    record.broodFrames !== null &&
      t('hive.timeline.inspection.broodFrames', { count: record.broodFrames }),
    record.honeyFrames !== null &&
      t('hive.timeline.inspection.honeyFrames', { count: record.honeyFrames }),
  ].filter(Boolean);
  const status = [
    record.queenStatus && t(`inspection.queen.${record.queenStatus}`),
    record.temperament && t(`inspection.temperament.${record.temperament}`),
  ].filter(Boolean);
  return (
    <TimelineEntry
      icon="clipboard-check-outline"
      title={t('hive.timeline.inspection.title')}
      date={date}
      details={[
        frames.length > 0 && frames.join(' · '),
        status.length > 0 && status.join(' · '),
        record.varroaMiteCount !== null &&
          t('hive.timeline.inspection.varroa', { count: record.varroaMiteCount }),
      ]}
      notes={record.notes}
    />
  );
}
