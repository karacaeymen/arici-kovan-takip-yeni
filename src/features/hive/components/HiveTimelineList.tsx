import type { ReactElement } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { EmptyState } from '../../../components/ui/EmptyState/EmptyState';
import { t } from '../../../i18n';
import { spacing } from '../../../theme';

import { FeedingTimelineItem, type FeedingTimelineRecord } from './timeline/FeedingTimelineItem';
import { HarvestTimelineItem, type HarvestTimelineRecord } from './timeline/HarvestTimelineItem';
import {
  InspectionTimelineItem,
  type InspectionTimelineRecord,
} from './timeline/InspectionTimelineItem';
import { QueenTimelineItem, type QueenTimelineRecord } from './timeline/QueenTimelineItem';
import { RelocationTimelineItem } from './timeline/RelocationTimelineItem';
import {
  TreatmentTimelineItem,
  type TreatmentTimelineRecord,
} from './timeline/TreatmentTimelineItem';
import type { QueenDiscColor } from './QueenDisc';

// Kovanın zaman çizelgesi (TODO.md T3.6): servisin birleştirip sıraladığı olaylar, her tür kendi
// bileşeniyle. Sanal listedir; üstte ekranın verdiği başlık (özet kartı, hızlı işlemler) durur.

interface Base<K extends string, R> {
  kind: K;
  id: string;
  date: string;
  record: R;
}

export type TimelineListEvent =
  | Base<'inspection', InspectionTimelineRecord>
  | (Base<'treatment', TreatmentTimelineRecord & { id: string }> & {
      withdrawalEndsOn: string | null;
    })
  | Base<'feeding', FeedingTimelineRecord>
  | Base<'harvest', HarvestTimelineRecord>
  | (Base<'relocation', { notes: string | null }> & {
      fromName: string | null;
      toName: string | null;
    })
  | (Base<'queenIntroduced', QueenTimelineRecord> & {
      color: QueenDiscColor | null;
      yearLabel: string | null;
    })
  | Base<'queenEnded', QueenTimelineRecord>;

export interface HiveTimelineListProps {
  events: readonly TimelineListEvent[];
  header: ReactElement;
  /** Liste altında bırakılacak boşluk (alt güvenli alan). */
  bottomInset?: number;
  /** Süren ilaçlamanın bitiş ekranını açar (ilaçlama kaydının kimliğiyle). */
  onEnterTreatmentEnd?: (treatmentId: string) => void;
}

function renderEvent(event: TimelineListEvent, onEnterTreatmentEnd?: (id: string) => void) {
  switch (event.kind) {
    case 'inspection':
      return <InspectionTimelineItem date={event.date} record={event.record} />;
    case 'treatment':
      return (
        <TreatmentTimelineItem
          date={event.date}
          record={event.record}
          withdrawalEndsOn={event.withdrawalEndsOn}
          onEnterEnd={onEnterTreatmentEnd && (() => onEnterTreatmentEnd(event.record.id))}
        />
      );
    case 'feeding':
      return <FeedingTimelineItem date={event.date} record={event.record} />;
    case 'harvest':
      return <HarvestTimelineItem date={event.date} record={event.record} />;
    case 'relocation':
      return (
        <RelocationTimelineItem
          date={event.date}
          record={event.record}
          fromName={event.fromName}
          toName={event.toName}
        />
      );
    case 'queenIntroduced':
      return (
        <QueenTimelineItem
          event="introduced"
          date={event.date}
          record={event.record}
          color={event.color}
          yearLabel={event.yearLabel}
        />
      );
    case 'queenEnded':
      return <QueenTimelineItem event="ended" date={event.date} record={event.record} />;
  }
}

export function HiveTimelineList({
  events,
  header,
  bottomInset = 0,
  onEnterTreatmentEnd,
}: HiveTimelineListProps) {
  return (
    <FlatList
      data={events}
      keyExtractor={(event) => event.id}
      contentContainerStyle={[styles.content, { paddingBottom: spacing.xl + bottomInset }]}
      initialNumToRender={12}
      windowSize={7}
      ListHeaderComponent={header}
      ListEmptyComponent={
        <EmptyState
          icon="timeline-text-outline"
          title={t('hive.detail.emptyTitle')}
          message={t('hive.detail.emptyMessage')}
        />
      }
      ItemSeparatorComponent={Gap}
      renderItem={({ item }) => renderEvent(item, onEnterTreatmentEnd)}
    />
  );
}

const Gap = () => <View style={styles.gap} />;

const styles = StyleSheet.create({
  content: { padding: spacing.screen },
  gap: { height: spacing.sm },
});
