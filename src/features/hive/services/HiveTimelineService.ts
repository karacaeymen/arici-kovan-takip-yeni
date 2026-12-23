import type { ApiaryRepository } from '../../../data/repositories/ApiaryRepository';
import type { FeedingRepository } from '../../../data/repositories/FeedingRepository';
import type { HarvestRepository } from '../../../data/repositories/HarvestRepository';
import type { HiveRepository } from '../../../data/repositories/HiveRepository';
import type { InspectionRepository } from '../../../data/repositories/InspectionRepository';
import type { QueenRepository } from '../../../data/repositories/QueenRepository';
import type { RelocationRepository } from '../../../data/repositories/RelocationRepository';
import type { TreatmentRepository } from '../../../data/repositories/TreatmentRepository';
import type { Feeding } from '../../../domain/entities/feeding';
import type { Harvest } from '../../../domain/entities/harvest';
import type { Inspection } from '../../../domain/entities/inspection';
import type { Queen } from '../../../domain/entities/queen';
import type { Relocation } from '../../../domain/entities/relocation';
import type { Treatment } from '../../../domain/entities/treatment';
import { queenAgeYears } from '../../../domain/queen/queen-age';
import { type QueenColor, queenMarkColor, queenYearLabel } from '../../../domain/queen/queen-color';
import {
  type CalendarDate,
  calendarDateOf,
  compareCalendarDates,
  compareTimestamps,
} from '../../../domain/shared/timestamps';
import { isInWithdrawal, withdrawalEndsOn } from '../../../domain/treatment/withdrawal-period';
import type { Clock } from '../../../lib/clock';
import { withServiceErrors } from '../../../lib/observability/withServiceErrors';

// Kovan detayı ve zaman çizelgesi (TODO.md T3.6). Kovanın tüm kayıtları (denetim, ilaçlama,
// besleme, bal sağımı, taşıma, kraliçe) tek, en yeniden eskiye sıralı olay listesinde birleşir.
//
// Sıralama anahtarı (`date`) **takvim günüdür** (`YYYY-MM-DD`): ilaçlama, besleme, sağım ve
// kraliçe kayıtları yalnızca gün taşır; denetim ve taşıma zaman damgasıdır ve cihazın yerel
// gününe çevrilir (gece yarısına yakın bir denetim de doğru günde görünür). Aynı gündeki olaylar
// kaydın yazıldığı ana (`stamp`: kraliçe bitişinde `updatedAt`, diğerlerinde `createdAt`) göre,
// o da eşitse olay türü ve kimliğe göre sıralanır: sıra her çizimde aynıdır.

interface EventBase<K extends string, R> {
  kind: K;
  /** Listede tekil anahtar (kraliçenin iki olayı aynı kayıttan gelir). */
  id: string;
  date: CalendarDate;
  /** Aynı gündeki olayların sırası için kaydın yazıldığı an. */
  stamp: string;
  record: R;
}

export type HiveTimelineEvent =
  | EventBase<'inspection', Inspection>
  | (EventBase<'treatment', Treatment> & {
      /** Arınmanın son günü (dahil); arınma yoksa `null`. */
      withdrawalEndsOn: CalendarDate | null;
    })
  | EventBase<'feeding', Feeding>
  | EventBase<'harvest', Harvest>
  | (EventBase<'relocation', Relocation> & { fromName: string | null; toName: string | null })
  | (EventBase<'queenIntroduced', Queen> & { color: QueenColor | null; yearLabel: string | null })
  | EventBase<'queenEnded', Queen>;

export type HiveTimelineEventKind = HiveTimelineEvent['kind'];

export interface HiveTimelineSources {
  inspections: readonly Inspection[];
  treatments: readonly Treatment[];
  feedings: readonly Feeding[];
  harvests: readonly Harvest[];
  relocations: readonly Relocation[];
  queens: readonly Queen[];
  /** Taşıma olaylarındaki arılık adları için `id → ad`. */
  apiaryNames?: ReadonlyMap<string, string>;
}

/** Arınma süresi süren ilaçlama: bal sağılmamalı. */
export interface ActiveWithdrawal {
  treatment: Treatment;
  /** Arınmanın son günü (dahil); ilaçlama sürüyorsa alt sınırdır, arınma yoksa `null`. */
  endsOn: CalendarDate | null;
  /** İlaçlama bitmedi (bitiş günü boş): arınma bitiş gününden sayılacak. */
  ongoing: boolean;
}

export interface HiveOverview {
  queen: {
    queen: Queen;
    color: QueenColor | null;
    yearLabel: string | null;
    ageYears: number | null;
  } | null;
  /** Son denetim ve yerel günü. */
  lastInspection: { inspection: Inspection; date: CalendarDate } | null;
  withdrawal: ActiveWithdrawal | null;
}

export interface HiveTimelineServiceDeps {
  hives: Pick<HiveRepository, 'watchById'>;
  apiaries: Pick<ApiaryRepository, 'watchByBusiness'>;
  inspections: Pick<InspectionRepository, 'watchByHive'>;
  treatments: Pick<TreatmentRepository, 'watchByHive'>;
  feedings: Pick<FeedingRepository, 'watchByHive'>;
  harvests: Pick<HarvestRepository, 'watchByHive'>;
  relocations: Pick<RelocationRepository, 'watchByHive'>;
  queens: Pick<QueenRepository, 'watchByHive'>;
  clock: Clock;
}

const KIND_ORDER: readonly HiveTimelineEventKind[] = [
  'queenIntroduced',
  'relocation',
  'inspection',
  'treatment',
  'feeding',
  'harvest',
  'queenEnded',
];

/** En yeni önce: gün, sonra yazılış anı, sonra tür ve kimlik. */
export function compareEvents(a: HiveTimelineEvent, b: HiveTimelineEvent): number {
  return (
    compareCalendarDates(b.date, a.date) ||
    compareTimestamps(b.stamp, a.stamp) ||
    KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) ||
    (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  );
}

/** Zaman damgasının cihazın yerel takvim günü. */
const dayOf = (timestamp: string): CalendarDate => calendarDateOf(new Date(timestamp));

/** Kayıtları tek olay listesine çevirir ve en yeniden eskiye sıralar (saf). */
export function buildTimeline(sources: HiveTimelineSources): HiveTimelineEvent[] {
  const names = sources.apiaryNames ?? new Map<string, string>();
  const events: HiveTimelineEvent[] = [
    ...sources.inspections.map((record) => ({
      kind: 'inspection' as const,
      id: `inspection:${record.id}`,
      date: dayOf(record.inspectedAt),
      stamp: record.createdAt,
      record,
    })),
    ...sources.treatments.map((record) => ({
      kind: 'treatment' as const,
      id: `treatment:${record.id}`,
      date: record.startedOn,
      stamp: record.createdAt,
      record,
      withdrawalEndsOn: withdrawalEndsOn(record),
    })),
    ...sources.feedings.map((record) => ({
      kind: 'feeding' as const,
      id: `feeding:${record.id}`,
      date: record.fedOn,
      stamp: record.createdAt,
      record,
    })),
    ...sources.harvests.map((record) => ({
      kind: 'harvest' as const,
      id: `harvest:${record.id}`,
      date: record.harvestedOn,
      stamp: record.createdAt,
      record,
    })),
    ...sources.relocations.map((record) => ({
      kind: 'relocation' as const,
      id: `relocation:${record.id}`,
      date: dayOf(record.movedAt),
      stamp: record.createdAt,
      record,
      fromName: names.get(record.fromApiaryId) ?? null,
      toName: names.get(record.toApiaryId) ?? null,
    })),
    ...sources.queens.map((record) => ({
      kind: 'queenIntroduced' as const,
      id: `queenIntroduced:${record.id}`,
      date: record.introducedOn,
      stamp: record.createdAt,
      record,
      color: queenMarkColor(record),
      yearLabel: queenYearLabel(record.birthYear),
    })),
    ...sources.queens.flatMap((record) =>
      record.endedOn === null
        ? []
        : [
            {
              kind: 'queenEnded' as const,
              id: `queenEnded:${record.id}`,
              date: record.endedOn,
              stamp: record.updatedAt,
              record,
            },
          ],
    ),
  ];
  return events.sort(compareEvents);
}

/**
 * Bugün arınma süresi içinde olan ilaçlamalardan arınması en geç biteni. Kural
 * `withdrawal-period.ts` ile aynıdır (başlangıçtan arınmanın son gününe kadar, ikisi de dahil);
 * ek olarak bitiş günü girilmemiş ve başlamış ilaçlama sürdüğü için her zaman etkindir.
 */
export function activeWithdrawal(
  treatments: readonly Treatment[],
  today: CalendarDate,
): ActiveWithdrawal | null {
  let best: ActiveWithdrawal | null = null;
  for (const treatment of treatments) {
    const ongoing =
      treatment.endedOn === null && compareCalendarDates(today, treatment.startedOn) >= 0;
    if (!ongoing && !isInWithdrawal(treatment, today)) continue;
    const candidate = { treatment, endsOn: withdrawalEndsOn(treatment), ongoing };
    if (!best || ranksAbove(candidate, best)) best = candidate;
  }
  return best;
}

/** Süren ilaçlama önce gelir; sonra arınması daha geç biten. */
function ranksAbove(a: ActiveWithdrawal, b: ActiveWithdrawal): boolean {
  if (a.ongoing !== b.ongoing) return a.ongoing;
  return compareCalendarDates(a.endsOn ?? '', b.endsOn ?? '') > 0;
}

export function createHiveTimelineService(deps: HiveTimelineServiceDeps) {
  // Canlı sorgular sarılmaz (bkz. ApiaryService): `useLiveQuery` sorgu bilgisine ihtiyaç duyar.
  const queries = {
    /** Kovan (silinmişse boş liste). */
    watchHive: (hiveId: string) => deps.hives.watchById(hiveId),
    /** İşletmenin arılıkları: kovanın arılık adı ve taşıma olaylarındaki adlar. */
    watchApiaries: (businessId: string) => deps.apiaries.watchByBusiness(businessId),
    watchInspections: (hiveId: string) => deps.inspections.watchByHive(hiveId),
    watchTreatments: (hiveId: string) => deps.treatments.watchByHive(hiveId),
    watchFeedings: (hiveId: string) => deps.feedings.watchByHive(hiveId),
    watchHarvests: (hiveId: string) => deps.harvests.watchByHive(hiveId),
    watchRelocations: (hiveId: string) => deps.relocations.watchByHive(hiveId),
    watchQueens: (hiveId: string) => deps.queens.watchByHive(hiveId),
  };

  const computed = withServiceErrors(
    {
      buildTimeline,
      /** Özet kartı: şu anki kraliçe, son denetim ve süren arınma. */
      overview(sources: Pick<HiveTimelineSources, 'inspections' | 'treatments' | 'queens'>) {
        const queen = sources.queens.find((record) => record.endedOn === null) ?? null;
        const lastInspection = [...sources.inspections].sort(
          (a, b) =>
            compareTimestamps(b.inspectedAt, a.inspectedAt) ||
            compareTimestamps(b.createdAt, a.createdAt),
        )[0];
        return {
          queen: queen && {
            queen,
            color: queenMarkColor(queen),
            yearLabel: queenYearLabel(queen.birthYear),
            ageYears: queenAgeYears(queen.birthYear, deps.clock),
          },
          lastInspection: lastInspection
            ? { inspection: lastInspection, date: dayOf(lastInspection.inspectedAt) }
            : null,
          withdrawal: activeWithdrawal(sources.treatments, calendarDateOf(deps.clock.now())),
        } satisfies HiveOverview;
      },
    },
    { feature: 'hive' },
  );

  return { ...queries, ...computed };
}

export type HiveTimelineService = ReturnType<typeof createHiveTimelineService>;
