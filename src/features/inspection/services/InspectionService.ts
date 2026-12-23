import type { HiveRepository } from '../../../data/repositories/HiveRepository';
import type { InspectionRepository } from '../../../data/repositories/InspectionRepository';
import type { Hive } from '../../../domain/entities/hive';
import {
  type Inspection,
  inspectionSchema,
  type QueenStatus,
  type Temperament,
  type VarroaMethod,
} from '../../../domain/entities/inspection';
import {
  varroaLevel,
  varroaRatePercent,
  type VarroaLevel,
} from '../../../domain/inspection/varroa-rate';
import type { Clock } from '../../../lib/clock';
import { withServiceErrors } from '../../../lib/observability/withServiceErrors';

// Hızlı kovan denetimi (TODO.md T3.1): form değerleri burada domain şemasıyla doğrulanır; ekran
// yalnızca hata türünü gösterir. Denetim zamanı kaydedildiği andır. Varroa oranı saf domain
// fonksiyonundan gelir. Toplu denetim oturumu (T3.2) aynı kaydı `sessionId` ile yazar.

export interface InspectionFormValues {
  beeFrames: number | null;
  broodFrames: number | null;
  honeyFrames: number | null;
  queenStatus: QueenStatus | null;
  varroaMethod: VarroaMethod | null;
  /** Sayılan akar (metin alanı; rakam). */
  varroaMiteCount: string;
  /** Örnekteki arı sayısı (metin alanı; yalnızca yıkama ve pudra şekeri). */
  varroaSampleSize: string;
  temperament: Temperament | null;
  notes: string;
}

export type CountError = 'required' | 'invalid';

export interface InspectionFormErrors {
  varroaMiteCount?: CountError;
  varroaSampleSize?: CountError;
  notes?: 'too_long';
  /** Hiçbir alan doldurulmadı. */
  form?: 'empty';
}

export type InspectionSaveResult =
  { ok: true; inspection: Inspection } | { ok: false; errors: InspectionFormErrors };

export interface VarroaSummary {
  ratePercent: number;
  level: VarroaLevel;
}

/** Yıkama ve pudra şekerinde yaygın örnek: yarım bardak ≈ 300 arı. */
export const DEFAULT_VARROA_SAMPLE = '300';

export const EMPTY_INSPECTION_FORM: InspectionFormValues = {
  beeFrames: null,
  broodFrames: null,
  honeyFrames: null,
  queenStatus: null,
  varroaMethod: null,
  varroaMiteCount: '',
  varroaSampleSize: '',
  temperament: null,
  notes: '',
};

export type InspectionHive = Pick<Hive, 'id' | 'businessId'>;

export interface InspectionServiceDeps {
  inspections: Pick<InspectionRepository, 'create' | 'watchByHive'>;
  hives: Pick<HiveRepository, 'watchById'>;
  createId: () => string;
  clock: Clock;
}

const needsSample = (method: VarroaMethod | null) =>
  method === 'alcohol_wash' || method === 'sugar_roll';

/** Boş metin `null`; rakam değilse ya da sınır dışıysa hata. */
function parseCount(text: string, min: number): number | null | 'invalid' {
  const trimmed = text.trim();
  if (trimmed === '') return null;
  if (!/^\d{1,5}$/.test(trimmed)) return 'invalid';
  const value = Number(trimmed);
  return value < min || value > 10_000 ? 'invalid' : value;
}

export function createInspectionService(deps: InspectionServiceDeps) {
  const varroaCounts = (values: InspectionFormValues) => {
    const errors: InspectionFormErrors = {};
    if (values.varroaMethod === null) return { errors, mites: null, sample: null };
    const mites = parseCount(values.varroaMiteCount, 0);
    if (mites === null) errors.varroaMiteCount = 'required';
    if (mites === 'invalid') errors.varroaMiteCount = 'invalid';
    let sample: number | null | 'invalid' = null;
    if (needsSample(values.varroaMethod)) {
      sample = parseCount(values.varroaSampleSize, 1);
      if (sample === null) errors.varroaSampleSize = 'required';
      if (sample === 'invalid') errors.varroaSampleSize = 'invalid';
    }
    return {
      errors,
      mites: typeof mites === 'number' ? mites : null,
      sample: typeof sample === 'number' ? sample : null,
    };
  };

  // Canlı sorgular sarılmaz (bkz. ApiaryService): `useLiveQuery` sorgu bilgisine ihtiyaç duyar.
  const queries = {
    /** Denetlenen kovan (silinmişse boş liste). */
    watchHive: (hiveId: string) => deps.hives.watchById(hiveId),
    /** Kovanın denetimleri, en yeniden eskiye. */
    watchHistory: (hiveId: string) => deps.inspections.watchByHive(hiveId),
    /** Formdaki sayımdan varroa oranı ve düzeyi; hesaplanamıyorsa `null`. */
    varroaSummary(values: InspectionFormValues): VarroaSummary | null {
      if (!needsSample(values.varroaMethod)) return null;
      const { mites, sample } = varroaCounts(values);
      const ratePercent = varroaRatePercent(mites, sample);
      return ratePercent === null ? null : { ratePercent, level: varroaLevel(ratePercent) };
    },
  };

  const commands = withServiceErrors(
    {
      /** Kaydeder; toplu denetimde (T3.2) kayıt oturumun `sessionId`'siyle gruplanır. */
      create(
        hive: InspectionHive,
        values: InspectionFormValues,
        options: { sessionId?: string } = {},
      ): InspectionSaveResult {
        const { errors, mites, sample } = varroaCounts(values);
        const filled =
          values.beeFrames !== null ||
          values.broodFrames !== null ||
          values.honeyFrames !== null ||
          values.queenStatus !== null ||
          values.varroaMethod !== null ||
          values.temperament !== null ||
          values.notes.trim() !== '';
        if (!filled) errors.form = 'empty';
        const now = deps.clock.now().toISOString();
        const parsed = inspectionSchema.safeParse({
          id: deps.createId(),
          businessId: hive.businessId,
          hiveId: hive.id,
          sessionId: options.sessionId ?? null,
          inspectedAt: now,
          beeFrames: values.beeFrames,
          broodFrames: values.broodFrames,
          honeyFrames: values.honeyFrames,
          queenStatus: values.queenStatus,
          varroaMethod: values.varroaMethod,
          varroaMiteCount: mites,
          varroaSampleSize: sample,
          temperament: values.temperament,
          notes: values.notes,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
        });
        if (!parsed.success) {
          for (const issue of parsed.error.issues) {
            const field = issue.path[0];
            if (field === 'notes' && issue.code === 'too_big') errors.notes = 'too_long';
            else if (field === 'varroaMiteCount' || field === 'varroaSampleSize') {
              errors[field] ??= 'invalid';
            } else throw new Error(`Denetim doğrulanamadı: ${String(field)} (${issue.code})`);
          }
        }
        if (!parsed.success || Object.keys(errors).length > 0) return { ok: false, errors };
        const { createdAt: _c, updatedAt: _u, deletedAt: _d, ...record } = parsed.data;
        return { ok: true, inspection: deps.inspections.create(record) };
      },
    },
    { feature: 'inspection' },
  );

  return { ...queries, ...commands };
}

export type InspectionService = ReturnType<typeof createInspectionService>;
