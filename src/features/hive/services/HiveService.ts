import type { ApiaryRepository } from '../../../data/repositories/ApiaryRepository';
import type { BusinessRepository } from '../../../data/repositories/BusinessRepository';
import type { HiveRepository } from '../../../data/repositories/HiveRepository';
import type { Apiary } from '../../../domain/entities/apiary';
import {
  type Hive,
  hiveSchema,
  type HiveStatus,
  hiveStatusSchema,
} from '../../../domain/entities/hive';
import {
  type HiveNumberError,
  type HiveRangeErrors,
  nextHiveNumber,
  parseHiveNumber,
  planHiveRange,
} from '../../../domain/hive/hive-numbering';
import type { Clock } from '../../../lib/clock';
import { withServiceErrors } from '../../../lib/observability/withServiceErrors';

// Kovanlar (TODO.md T2.3–T2.4): tekli ve toplu ekleme, liste ve toplu durum değişikliği. Arılık örneğinin (T2.2) düzenini izler:
// form değerleri burada domain şemasıyla doğrulanır, ekran yalnızca hata türünü gösterir.
// Numara işletme içinde benzersizdir (silinmiş kovanların numarası yeniden kullanılabilir).

export interface HiveFormValues {
  number: string;
  name: string;
  notes: string;
}

export interface HiveFormErrors {
  number?: HiveNumberError;
  name?: 'too_long';
  notes?: 'too_long';
}

export type HiveSaveResult = { ok: true; hive: Hive } | { ok: false; errors: HiveFormErrors };

export interface HiveRangeValues {
  from: string;
  to: string;
}

export type HiveBulkResult = { ok: true; hives: Hive[] } | { ok: false; errors: HiveRangeErrors };

/** Kovanların ekleneceği arılık. */
export type HiveApiary = Pick<Apiary, 'id' | 'businessId'>;

export const EMPTY_HIVE_FORM: HiveFormValues = { number: '', name: '', notes: '' };

export interface HiveServiceDeps {
  hives: Pick<
    HiveRepository,
    'create' | 'createMany' | 'updateMany' | 'listByBusiness' | 'watchByBusiness'
  >;
  apiaries: Pick<ApiaryRepository, 'watchById' | 'watchByBusiness'>;
  businesses: Pick<BusinessRepository, 'watchByOwner'>;
  createId: () => string;
  clock: Clock;
}

export function createHiveService(deps: HiveServiceDeps) {
  const usedNumbers = (businessId: string) =>
    new Set(deps.hives.listByBusiness(businessId).map((hive) => hive.number));

  /** Yeni kovan kaydı; domain şemasıyla doğrulanır. */
  const buildHive = (
    apiary: HiveApiary,
    fields: { number: number; name: string | null; notes: string | null },
  ) => {
    const now = deps.clock.now().toISOString();
    return hiveSchema.safeParse({
      id: deps.createId(),
      businessId: apiary.businessId,
      apiaryId: apiary.id,
      number: fields.number,
      name: fields.name,
      status: 'active',
      notes: fields.notes,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    });
  };

  const toNew = ({ id, businessId, apiaryId, number, name, status, notes }: Hive) => ({
    id,
    businessId,
    apiaryId,
    number,
    name,
    status,
    notes,
  });

  // Canlı sorgular sarılmaz (bkz. ApiaryService): `useLiveQuery` sorgu bilgisine ihtiyaç duyar.
  const queries = {
    /** Kovanların ekleneceği arılık (silinmişse boş liste). */
    watchApiary: (id: string) => deps.apiaries.watchById(id),
    /** Kullanıcının işletmesi (T2.4 liste bunun kovanlarını gösterir). */
    watchBusinesses: (ownerId: string) => deps.businesses.watchByOwner(ownerId),
    /** İşletmenin tüm kovanları, numaraya göre. */
    watchHives: (businessId: string) => deps.hives.watchByBusiness(businessId),
    /** İşletmenin arılıkları (kartlarda arılık adı için). */
    watchApiaries: (businessId: string) => deps.apiaries.watchByBusiness(businessId),
  };

  const commands = withServiceErrors(
    {
      /** Formda önerilecek sıradaki numara; hiç boş numara yoksa `null`. */
      suggestNumber(businessId: string): number | null {
        return nextHiveNumber(usedNumbers(businessId));
      },

      create(apiary: HiveApiary, values: HiveFormValues): HiveSaveResult {
        const errors: HiveFormErrors = {};
        const number = parseHiveNumber(values.number, usedNumbers(apiary.businessId));
        if (!number.ok) errors.number = number.error;
        const parsed = buildHive(apiary, {
          number: number.ok ? number.number : 1,
          name: values.name,
          notes: values.notes,
        });
        if (!parsed.success) {
          for (const issue of parsed.error.issues) {
            const field = issue.path[0];
            if ((field === 'name' || field === 'notes') && issue.code === 'too_big') {
              errors[field] = 'too_long';
            } else throw new Error(`Kovan doğrulanamadı: ${String(field)} (${issue.code})`);
          }
        }
        if (!parsed.success || Object.keys(errors).length > 0) return { ok: false, errors };
        return { ok: true, hive: deps.hives.create(toNew(parsed.data)) };
      },

      /** Aralıktaki tüm kovanları tek transaction'da ekler; biri bile eklenemezse hiçbiri eklenmez. */
      createRange(apiary: HiveApiary, values: HiveRangeValues): HiveBulkResult {
        const plan = planHiveRange(values.from, values.to, usedNumbers(apiary.businessId));
        if (!plan.ok) return plan;
        const records = plan.numbers.map((number) => {
          const parsed = buildHive(apiary, { number, name: null, notes: null });
          if (!parsed.success) throw new Error(`Kovan doğrulanamadı: ${number}`);
          return toNew(parsed.data);
        });
        return { ok: true, hives: deps.hives.createMany(records) };
      },

      /** Seçilen kovanların durumunu tek transaction'da değiştirir (T2.4 toplu işlem). */
      setStatus(ids: readonly string[], status: HiveStatus): Hive[] {
        return deps.hives.updateMany(ids, { status: hiveStatusSchema.parse(status) });
      },
    },
    { feature: 'hive' },
  );

  return { ...queries, ...commands };
}

export type HiveService = ReturnType<typeof createHiveService>;
