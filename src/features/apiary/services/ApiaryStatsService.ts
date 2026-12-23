import type { ApiaryRepository } from '../../../data/repositories/ApiaryRepository';
import type { HarvestRepository } from '../../../data/repositories/HarvestRepository';
import type { HiveRepository } from '../../../data/repositories/HiveRepository';
import type { InspectionRepository } from '../../../data/repositories/InspectionRepository';
import type { TreatmentRepository } from '../../../data/repositories/TreatmentRepository';
import { type ApiaryAlert, computeApiaryAlerts } from '../../../domain/apiary/apiary-alerts';
import {
  type ApiaryRecords,
  type ApiaryStats,
  computeApiaryStats,
} from '../../../domain/apiary/apiary-stats';
import type { Clock } from '../../../lib/clock';
import { withServiceErrors } from '../../../lib/observability/withServiceErrors';

// Arılık özet paneli (TODO.md T3.7): her kartın hook'u kendi kayıtlarını buradan canlı okur,
// sayıları ve uyarıları saf domain fonksiyonlarıyla buradan alır. Denetim, ilaçlama ve hasat
// işletme genelinden okunur, arılığın kovanlarına göre domain'de süzülür: kovan arılık
// değiştirince kayıtları da bekletmeden panele girer.

export interface ApiaryStatsServiceDeps {
  apiaries: Pick<ApiaryRepository, 'watchById'>;
  hives: Pick<HiveRepository, 'watchByApiary'>;
  inspections: Pick<InspectionRepository, 'watchByBusiness'>;
  treatments: Pick<TreatmentRepository, 'watchByBusiness'>;
  harvests: Pick<HarvestRepository, 'watchByBusiness'>;
  clock: Clock;
}

export function createApiaryStatsService(deps: ApiaryStatsServiceDeps) {
  // Canlı sorgular sarılmaz: `withServiceErrors` thenable sonucu Promise'e çevirir.
  const queries = {
    /** Tek arılık (işletmesini bulmak için). */
    watchApiary: (id: string) => deps.apiaries.watchById(id),
    /** Arılığın kovanları, her durumda. */
    watchHives: (apiaryId: string) => deps.hives.watchByApiary(apiaryId),
    watchInspections: (businessId: string) => deps.inspections.watchByBusiness(businessId),
    watchTreatments: (businessId: string) => deps.treatments.watchByBusiness(businessId),
    watchHarvests: (businessId: string) => deps.harvests.watchByBusiness(businessId),
  };

  const commands = withServiceErrors(
    {
      /** Panelin sayı kartları; "bugün" ve "bu sezon" saatten alınır. */
      stats(records: ApiaryRecords): ApiaryStats {
        return computeApiaryStats(records, deps.clock.now());
      },
      /** Dikkat isteyen kovanlar, önem sırasıyla; yoksa boş liste. */
      alerts(records: Pick<ApiaryRecords, 'hives' | 'inspections' | 'treatments'>): ApiaryAlert[] {
        return computeApiaryAlerts(records, deps.clock.now());
      },
    },
    { feature: 'apiary' },
  );

  return { ...queries, ...commands };
}

export type ApiaryStatsService = ReturnType<typeof createApiaryStatsService>;
