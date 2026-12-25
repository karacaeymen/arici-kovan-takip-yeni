import type { ApiaryRepository } from '../../data/repositories/ApiaryRepository';
import type { FeedingRepository } from '../../data/repositories/FeedingRepository';
import type { HarvestRepository } from '../../data/repositories/HarvestRepository';
import type { HiveRepository } from '../../data/repositories/HiveRepository';
import type { InspectionRepository } from '../../data/repositories/InspectionRepository';
import type { QueenRepository } from '../../data/repositories/QueenRepository';
import type { ReferenceCacheRepository } from '../../data/repositories/ReferenceCacheRepository';
import type { TaskRepository } from '../../data/repositories/TaskRepository';
import type { TreatmentRepository } from '../../data/repositories/TreatmentRepository';
import type { Rule } from '../../domain/calendar/Rule';
import type { ReferenceEntry, RuleContextInput } from '../../domain/calendar/RuleContext';
import { createRuleEngine, type RuleFailure } from '../../domain/calendar/RuleEngine';
import { ruleRegistry } from '../../domain/calendar/rules';
import { planRuleTasks } from '../../domain/calendar/task-dedup';
import type { Apiary } from '../../domain/entities/apiary';
import { climateProfileSchema } from '../../domain/reference/climate-profile';
import { nectarFlowSchema } from '../../domain/reference/nectar-flow';
import { treatmentProductSchema } from '../../domain/reference/treatment-product';
import type { WeatherSignals } from '../../domain/weather/weather-signals';
import type { Clock } from '../../lib/clock';
import { reportError } from '../../lib/observability/report';
import { withServiceErrors } from '../../lib/observability/withServiceErrors';

// Görev üretim servisi (TODO.md T4.6): bir arılığın kayıtlarından kural bağlamını kurar, kural
// motorunu çalıştırır ve önerileri yerel görevlerle uzlaştırır (`planRuleTasks`). Plan yerel
// veritabanına yazılır; görevler oradan outbox ile sunucuya gider. Servis UI'dan bağımsızdır ve
// ne zaman çalışacağını bilmez: çağıran (takvim ekranı, senkron sonrası) karar verir.
//
// Aynı veriyle ikinci çalıştırma hiçbir şey yazmaz; böylece servis istenildiği kadar sık
// çağrılabilir. Hatalı kural diğerlerini durdurmaz: hatası bildirilir ve sonuçta döner.

export const CLIMATE_PROFILES_TABLE = 'climate_profiles';
export const NECTAR_FLOWS_TABLE = 'nectar_flows';
export const TREATMENT_PRODUCTS_TABLE = 'treatment_products';

export interface TaskMaterializerDeps {
  apiaries: Pick<ApiaryRepository, 'listByBusiness'>;
  hives: Pick<HiveRepository, 'listByApiary'>;
  inspections: Pick<InspectionRepository, 'listByHive'>;
  treatments: Pick<TreatmentRepository, 'listByHive'>;
  feedings: Pick<FeedingRepository, 'listByHive'>;
  harvests: Pick<HarvestRepository, 'listByHive'>;
  queens: Pick<QueenRepository, 'listByHive'>;
  tasks: Pick<TaskRepository, 'listByBusiness' | 'createMany' | 'update' | 'remove'>;
  referenceCache: Pick<ReferenceCacheRepository, 'getItems'>;
  createId: () => string;
  clock: Clock;
  /** Çalıştırılacak kurallar; varsayılan `rules/index.ts` kaydı (testler kendi kurallarını verir). */
  rules?: readonly Rule[];
  /** Arılığın hava sinyalleri (T5.3, `WeatherSignalService`); verilmezse hava kuralları öneri üretmez. */
  weather?: { signalsFor(apiaryId: string): WeatherSignals | null };
}

export interface MaterializeResult {
  created: number;
  updated: number;
  removed: number;
  /** Hata veren ya da geçersiz öneri döndüren kurallar (diğerleri çalışmaya devam etti). */
  failures: RuleFailure[];
}

const EMPTY_RESULT: MaterializeResult = { created: 0, updated: 0, removed: 0, failures: [] };

function addResults(a: MaterializeResult, b: MaterializeResult): MaterializeResult {
  return {
    created: a.created + b.created,
    updated: a.updated + b.updated,
    removed: a.removed + b.removed,
    failures: [...a.failures, ...b.failures],
  };
}

export function createTaskMaterializerService(deps: TaskMaterializerDeps) {
  const engine = createRuleEngine(deps.rules ?? ruleRegistry, deps.clock);

  /** Önbellekteki referans öğeleri; şemaya uymayan öğe bağlama girmez. */
  function referenceEntries<T>(
    table: string,
    schema: { safeParse(data: unknown): { success: true; data: T } | { success: false } },
  ): ReferenceEntry<T>[] {
    return deps.referenceCache.getItems(table).flatMap((item) => {
      const parsed = schema.safeParse(item.data);
      return parsed.success ? [{ code: item.code, data: parsed.data }] : [];
    });
  }

  function contextInput(apiary: Apiary): RuleContextInput {
    const hives = deps.hives.listByApiary(apiary.id);
    const perHive = <T>(list: (hiveId: string) => T[]) => hives.flatMap((hive) => list(hive.id));
    return {
      apiary,
      hives,
      inspections: perHive(deps.inspections.listByHive),
      treatments: perHive(deps.treatments.listByHive),
      feedings: perHive(deps.feedings.listByHive),
      harvests: perHive(deps.harvests.listByHive),
      queens: perHive(deps.queens.listByHive),
      reference: {
        climateProfiles: referenceEntries(CLIMATE_PROFILES_TABLE, climateProfileSchema),
        nectarFlows: referenceEntries(NECTAR_FLOWS_TABLE, nectarFlowSchema),
        treatmentProducts: referenceEntries(TREATMENT_PRODUCTS_TABLE, treatmentProductSchema),
      },
      weather: deps.weather?.signalsFor(apiary.id) ?? null,
    };
  }

  function materializeApiary(apiary: Apiary): MaterializeResult {
    const result = engine.run(contextInput(apiary));
    for (const failure of result.failures) {
      reportError(new Error(`Takvim kuralı başarısız: ${failure.ruleId} (${failure.reason})`), {
        layer: 'service',
        feature: 'calendar',
        operation: 'materializeApiary',
      });
    }

    const tasks = deps.tasks
      .listByBusiness(apiary.businessId)
      .filter((task) => task.source === 'rule' && task.apiaryId === apiary.id);
    const plan = planRuleTasks(result.recommendations, tasks);

    if (plan.create.length > 0) {
      deps.tasks.createMany(
        plan.create.map((content) => ({
          ...content,
          id: deps.createId(),
          businessId: apiary.businessId,
          source: 'rule' as const,
          status: 'pending' as const,
          completedAt: null,
          snoozedUntil: null,
          notes: null,
        })),
      );
    }
    for (const { id, changes } of plan.update) deps.tasks.update(id, changes);
    for (const id of plan.remove) deps.tasks.remove(id);

    return {
      created: plan.create.length,
      updated: plan.update.length,
      removed: plan.remove.length,
      failures: result.failures,
    };
  }

  return withServiceErrors(
    {
      /** Bir arılığın kural görevlerini önerilerle uzlaştırır. */
      materializeApiary,
      /** İşletmenin bütün arılıkları için `materializeApiary`. */
      materializeBusiness(businessId: string): MaterializeResult {
        return deps.apiaries
          .listByBusiness(businessId)
          .reduce((total, apiary) => addResults(total, materializeApiary(apiary)), EMPTY_RESULT);
      },
    },
    { feature: 'calendar' },
  );
}

export type TaskMaterializerService = ReturnType<typeof createTaskMaterializerService>;
