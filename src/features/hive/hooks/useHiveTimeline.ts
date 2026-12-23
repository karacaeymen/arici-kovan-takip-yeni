import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';

import type { Apiary } from '../../../domain/entities/apiary';
import type { Feeding } from '../../../domain/entities/feeding';
import type { Harvest } from '../../../domain/entities/harvest';
import type { Hive } from '../../../domain/entities/hive';
import type { Inspection } from '../../../domain/entities/inspection';
import type { Queen } from '../../../domain/entities/queen';
import type { Relocation } from '../../../domain/entities/relocation';
import type { Treatment } from '../../../domain/entities/treatment';
import { getHiveTimelineService } from '../services';

// Kovan detayı (TODO.md T3.6): Screen → hook → HiveTimelineService.watch*() → Repository. Her
// kaynak canlıdır; olayların birleştirilmesi, sıralanması ve özet servistedir.

export function useHiveTimeline(hiveId: string) {
  const service = getHiveTimelineService();
  const hive = useLiveQuery(
    useMemo(() => service.watchHive(hiveId), [service, hiveId]),
    [hiveId],
  );
  const hiveRow = (hive.data[0] as Hive | undefined) ?? null;
  const businessId = hiveRow?.businessId ?? '';
  const apiaries = useLiveQuery(
    useMemo(() => service.watchApiaries(businessId), [service, businessId]),
    [businessId],
  );
  const inspections = useLiveQuery(
    useMemo(() => service.watchInspections(hiveId), [service, hiveId]),
    [hiveId],
  );
  const treatments = useLiveQuery(
    useMemo(() => service.watchTreatments(hiveId), [service, hiveId]),
    [hiveId],
  );
  const feedings = useLiveQuery(
    useMemo(() => service.watchFeedings(hiveId), [service, hiveId]),
    [hiveId],
  );
  const harvests = useLiveQuery(
    useMemo(() => service.watchHarvests(hiveId), [service, hiveId]),
    [hiveId],
  );
  const relocations = useLiveQuery(
    useMemo(() => service.watchRelocations(hiveId), [service, hiveId]),
    [hiveId],
  );
  const queens = useLiveQuery(
    useMemo(() => service.watchQueens(hiveId), [service, hiveId]),
    [hiveId],
  );

  const apiaryNames = useMemo(
    () => new Map((apiaries.data as Apiary[]).map((apiary) => [apiary.id, apiary.name])),
    [apiaries.data],
  );
  const events = useMemo(
    () =>
      service.buildTimeline({
        inspections: inspections.data as Inspection[],
        treatments: treatments.data as Treatment[],
        feedings: feedings.data as Feeding[],
        harvests: harvests.data as Harvest[],
        relocations: relocations.data as Relocation[],
        queens: queens.data as Queen[],
        apiaryNames,
      }),
    [
      service,
      inspections.data,
      treatments.data,
      feedings.data,
      harvests.data,
      relocations.data,
      queens.data,
      apiaryNames,
    ],
  );
  const overview = useMemo(
    () =>
      service.overview({
        inspections: inspections.data as Inspection[],
        treatments: treatments.data as Treatment[],
        queens: queens.data as Queen[],
      }),
    [service, inspections.data, treatments.data, queens.data],
  );

  const sources = [
    hive,
    apiaries,
    inspections,
    treatments,
    feedings,
    harvests,
    relocations,
    queens,
  ];
  return {
    loaded: sources.every((source) => source.updatedAt !== undefined),
    hive: hiveRow,
    apiaryName: hiveRow ? (apiaryNames.get(hiveRow.apiaryId) ?? null) : null,
    overview,
    events,
  };
}

export type HiveTimelineView = ReturnType<typeof useHiveTimeline>;
