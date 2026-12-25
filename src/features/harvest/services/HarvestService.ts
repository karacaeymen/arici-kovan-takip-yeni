import type { BusinessRepository } from '../../../data/repositories/BusinessRepository';
import type { HarvestRepository } from '../../../data/repositories/HarvestRepository';
import type { HiveRepository } from '../../../data/repositories/HiveRepository';
import type { TreatmentRepository } from '../../../data/repositories/TreatmentRepository';
import { type Harvest, harvestSchema } from '../../../domain/entities/harvest';
import type { Hive } from '../../../domain/entities/hive';
import { findWithdrawalConflicts } from '../../../domain/harvest/withdrawal-conflict';
import {
  type CalendarDate,
  calendarDateOf,
  compareCalendarDates,
  parseDisplayDate,
} from '../../../domain/shared/timestamps';
import type { Clock } from '../../../lib/clock';
import { formatCalendarDate } from '../../../lib/format';
import { withServiceErrors } from '../../../lib/observability/withServiceErrors';

// Bal sağımı (TODO.md T3.5): tek kovan da toplu seçim de aynı yoldan geçer; girilen miktar her
// kovan için ayrı kayıttır ve hepsi tek transaction'da yazılır (`createMany`). Kayıttan önce her
// kovanın ilaçlamaları saf `findWithdrawalConflicts` ile denetlenir; arınma süresi dolmamışsa
// kayıt yapılmaz, çakışmalar döner. Kullanıcı "Yine de kaydet" derse çakışan kovanların kaydı
// `withdrawalWarningAcknowledged: true` ile girilir.

export interface HarvestFormValues {
  /** Sağım günü, `GG.AA.YYYY`. */
  harvestedOn: string;
  /** Kovan başına sağılan çerçeve (metin alanı; rakam). */
  frameCount: string;
  /** Kovan başına bal, kg (metin alanı; virgüllü ondalık olur). */
  weightKg: string;
  notes: string;
}

export interface HarvestFormErrors {
  harvestedOn?: 'invalid' | 'future';
  frameCount?: 'invalid';
  weightKg?: 'invalid';
  /** Çerçeve sayısı ya da ağırlıktan hiçbiri girilmedi. */
  amount?: 'required';
  notes?: 'too_long';
}

/** Arınma süresi dolmamış bir ilaçlama. */
export interface HarvestConflict {
  hiveId: string;
  hiveNumber: number;
  /** Süren ilaçlamada bitiş ekranını açmak için. */
  treatmentId: string;
  productCode: string;
  /** Balın sağılabileceği ilk gün; ilaçlama sürüyorsa `null`. */
  safeOn: CalendarDate | null;
}

export type HarvestSaveResult =
  | { status: 'saved'; harvests: Harvest[] }
  | { status: 'invalid'; errors: HarvestFormErrors }
  | { status: 'conflict'; conflicts: HarvestConflict[] };

export type HarvestHive = Pick<Hive, 'id' | 'businessId' | 'number'>;

export interface HarvestServiceDeps {
  harvests: Pick<HarvestRepository, 'createMany'>;
  treatments: Pick<TreatmentRepository, 'listByHive'>;
  hives: Pick<HiveRepository, 'watchByBusiness'>;
  businesses: Pick<BusinessRepository, 'watchByOwner'>;
  createId: () => string;
  clock: Clock;
}

/** Boş metin `null`; 1–3 haneli tam sayı değilse hata. */
function parseFrames(text: string): number | null | 'invalid' {
  const trimmed = text.trim();
  if (trimmed === '') return null;
  return /^\d{1,3}$/.test(trimmed) ? Number(trimmed) : 'invalid';
}

/** Boş metin `null`; en çok iki ondalıklı sayı değilse hata (`12,5` ve `12.5` olur). */
function parseWeight(text: string): number | null | 'invalid' {
  const trimmed = text.trim();
  if (trimmed === '') return null;
  return /^\d{1,4}([.,]\d{1,2})?$/.test(trimmed) ? Number(trimmed.replace(',', '.')) : 'invalid';
}

export function createHarvestService(deps: HarvestServiceDeps) {
  const today = (): CalendarDate => calendarDateOf(deps.clock.now());

  const validate = (values: HarvestFormValues) => {
    const errors: HarvestFormErrors = {};
    const harvestedOn = parseDisplayDate(values.harvestedOn);
    if (harvestedOn === null) errors.harvestedOn = 'invalid';
    else if (compareCalendarDates(harvestedOn, today()) > 0) errors.harvestedOn = 'future';
    const frames = parseFrames(values.frameCount);
    if (frames === 'invalid') errors.frameCount = 'invalid';
    const weight = parseWeight(values.weightKg);
    if (weight === 'invalid') errors.weightKg = 'invalid';
    if (values.frameCount.trim() === '' && values.weightKg.trim() === '')
      errors.amount = 'required';
    return {
      errors,
      harvestedOn: harvestedOn ?? today(),
      frameCount: typeof frames === 'number' ? frames : null,
      weightKg: typeof weight === 'number' ? weight : null,
    };
  };

  const conflictsOf = (hives: readonly HarvestHive[], harvestedOn: CalendarDate) =>
    hives.flatMap((hive) =>
      findWithdrawalConflicts(deps.treatments.listByHive(hive.id), harvestedOn).map(
        ({ treatment, safeOn }): HarvestConflict => ({
          hiveId: hive.id,
          hiveNumber: hive.number,
          treatmentId: treatment.id,
          productCode: treatment.productCode,
          safeOn,
        }),
      ),
    );

  // Canlı sorgular sarılmaz (bkz. ApiaryService): `useLiveQuery` sorgu bilgisine ihtiyaç duyar.
  const queries = {
    /** Kullanıcının işletmesi. */
    watchBusinesses: (ownerId: string) => deps.businesses.watchByOwner(ownerId),
    /** İşletmenin kovanları (sağılanlar bunların içinden seçilir). */
    watchHives: (businessId: string) => deps.hives.watchByBusiness(businessId),
  };

  const commands = withServiceErrors(
    {
      /** Boş form: sağım günü bugün. */
      emptyForm(): HarvestFormValues {
        return {
          harvestedOn: formatCalendarDate(today()),
          frameCount: '',
          weightKg: '',
          notes: '',
        };
      },

      /**
       * Her kovana bir sağım kaydı yazar. `acknowledged` değilse ve arınma süresi dolmamış
       * ilaçlama varsa hiçbir şey yazmaz, çakışmaları döndürür.
       */
      create(
        hives: readonly HarvestHive[],
        values: HarvestFormValues,
        { acknowledged = false }: { acknowledged?: boolean } = {},
      ): HarvestSaveResult {
        if (hives.length === 0) throw new Error('Sağım için kovan seçilmedi');
        const { errors, harvestedOn, frameCount, weightKg } = validate(values);
        const now = deps.clock.now().toISOString();
        const records = hives.map((hive) => ({
          id: deps.createId(),
          businessId: hive.businessId,
          hiveId: hive.id,
          harvestedOn,
          frameCount,
          weightKg,
          withdrawalWarningAcknowledged: false,
          notes: values.notes,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
        }));
        const parsed = records.map((record) => harvestSchema.safeParse(record));
        for (const result of parsed) {
          if (result.success) continue;
          for (const issue of result.error.issues) {
            const field = issue.path[0];
            // Miktarın boş olduğu (`custom`) `validate`'te yakalanır.
            if (issue.code === 'custom') continue;
            if (field === 'notes' && issue.code === 'too_big') errors.notes = 'too_long';
            else if (field === 'frameCount' || field === 'weightKg') errors[field] = 'invalid';
            else throw new Error(`Sağım doğrulanamadı: ${String(field)} (${issue.code})`);
          }
        }
        if (Object.keys(errors).length > 0) return { status: 'invalid', errors };

        const conflicts = conflictsOf(hives, harvestedOn);
        if (conflicts.length > 0 && !acknowledged) return { status: 'conflict', conflicts };
        const flagged = new Set(conflicts.map((conflict) => conflict.hiveId));
        const harvests = deps.harvests.createMany(
          parsed.map((result) => {
            if (!result.success) throw new Error('Sağım doğrulanamadı');
            const { createdAt: _c, updatedAt: _u, deletedAt: _d, ...record } = result.data;
            return { ...record, withdrawalWarningAcknowledged: flagged.has(record.hiveId) };
          }),
        );
        return { status: 'saved', harvests };
      },
    },
    { feature: 'harvest' },
  );

  return { ...queries, ...commands };
}

export type HarvestService = ReturnType<typeof createHarvestService>;
