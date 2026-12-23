import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';

import type { ApiaryStats } from '../../../domain/apiary/apiary-stats';
import type { Apiary } from '../../../domain/entities/apiary';
import type { Harvest } from '../../../domain/entities/harvest';
import type { Hive } from '../../../domain/entities/hive';
import type { Inspection } from '../../../domain/entities/inspection';
import type { Treatment } from '../../../domain/entities/treatment';
import { getApiaryStatsService } from '../services';

// Özet panelinin sayı kartı (TODO.md T3.7): Screen → hook → ApiaryStatsService.watch*() →
// Repository. Kart kendi kayıtlarını canlı okur; diğer kartlardan bağımsızdır.

export function useApiaryStats(apiaryId: string) {
  const service = getApiaryStatsService();
  const apiaryQuery = useMemo(() => service.watchApiary(apiaryId), [service, apiaryId]);
  const apiary = useLiveQuery(apiaryQuery, [apiaryId]);
  const businessId = (apiary.data[0] as Apiary | undefined)?.businessId ?? '';

  const hiveQuery = useMemo(() => service.watchHives(apiaryId), [service, apiaryId]);
  const hives = useLiveQuery(hiveQuery, [apiaryId]);
  const inspectionQuery = useMemo(
    () => service.watchInspections(businessId),
    [service, businessId],
  );
  const inspections = useLiveQuery(inspectionQuery, [businessId]);
  const treatmentQuery = useMemo(() => service.watchTreatments(businessId), [service, businessId]);
  const treatments = useLiveQuery(treatmentQuery, [businessId]);
  const harvestQuery = useMemo(() => service.watchHarvests(businessId), [service, businessId]);
  const harvests = useLiveQuery(harvestQuery, [businessId]);

  const stats = useMemo<ApiaryStats>(
    () =>
      service.stats({
        hives: hives.data as Hive[],
        inspections: inspections.data as Inspection[],
        treatments: treatments.data as Treatment[],
        harvests: harvests.data as Harvest[],
      }),
    [service, hives.data, inspections.data, treatments.data, harvests.data],
  );

  return {
    loaded: [apiary, hives, inspections, treatments, harvests].every(
      (result) => result.updatedAt !== undefined,
    ),
    stats,
  };
}

export type ApiaryStatsView = ReturnType<typeof useApiaryStats>;
