import type { BusinessRepository } from '../../../data/repositories/BusinessRepository';
import type { HiveRepository } from '../../../data/repositories/HiveRepository';
import type { ReferenceCacheRepository } from '../../../data/repositories/ReferenceCacheRepository';
import type { TreatmentRepository } from '../../../data/repositories/TreatmentRepository';
import type { Hive } from '../../../domain/entities/hive';
import { type Treatment, treatmentSchema } from '../../../domain/entities/treatment';
import {
  type CalendarDate,
  calendarDateOf,
  compareCalendarDates,
  parseDisplayDate,
} from '../../../domain/shared/timestamps';
import { withdrawalEndsOn } from '../../../domain/treatment/withdrawal-period';
import type { Clock } from '../../../lib/clock';
import { formatCalendarDate } from '../../../lib/format';
import { withServiceErrors } from '../../../lib/observability/withServiceErrors';

// İlaçlama kaydı (TODO.md T3.3): seçilen kovanların her birine aynı ilaçlama tek transaction'da
// yazılır. Ürün referans içerikten (`treatment_products`, T4.1–T4.2) seçilir ve arınma süresi
// üründen kopyalanır; liste henüz inmediyse ya da ürün listede yoksa ad elle yazılır (kod
// alanında saklanır) ve arınma süresi etiketinden elle girilir. Hesap saf domain fonksiyonundadır.
// Bitiş günü boş bırakılan (süren) ilaçlamanın bitişi sonradan `end` ile girilir; kayıt senkron
// `update` ile değişir, yani outbox'a gider.

export const TREATMENT_PRODUCTS_TABLE = 'treatment_products';

/** Listedeki ürün. Arınma süresi içerikte yoksa `null` (arıcı elle girer). */
export interface TreatmentProduct {
  code: string;
  name: string;
  withdrawalDays: number | null;
}

export interface TreatmentFormValues {
  /** Listeden seçilen ürünün kodu ya da elle yazılan ürün adı. */
  productCode: string;
  /** Listeden seçildiyse ürünün adı; elle yazıldıysa `null`. */
  productName: string | null;
  /** `GG.AA.YYYY`. */
  startedOn: string;
  /** `GG.AA.YYYY`; boş = uygulama sürüyor. */
  endedOn: string;
  dose: string;
  /** Gün sayısı (metin alanı; rakam). */
  withdrawalDays: string;
  notes: string;
}

export interface TreatmentFormErrors {
  productCode?: 'required' | 'too_long';
  startedOn?: 'invalid' | 'future';
  endedOn?: 'invalid' | 'future' | 'before_start';
  dose?: 'too_long';
  withdrawalDays?: 'required' | 'invalid';
  notes?: 'too_long';
  /** İlaçlanacak kovan yok. */
  form?: 'no_hives';
}

export type TreatmentSaveResult =
  { ok: true; treatments: Treatment[] } | { ok: false; errors: TreatmentFormErrors };

/** Süren ilaçlamanın bitişi. */
export interface TreatmentEndValues {
  /** `GG.AA.YYYY`. */
  endedOn: string;
}

export interface TreatmentEndErrors {
  endedOn?: 'required' | 'invalid' | 'future' | 'before_start';
  /** Kayıt yok ya da silinmiş; ya da bitiş günü zaten girilmiş. */
  form?: 'not_found' | 'already_ended';
}

export type TreatmentEndResult =
  { ok: true; treatment: Treatment } | { ok: false; errors: TreatmentEndErrors };

type EndedOnCheck =
  | { endedOn: CalendarDate; error: null }
  | { endedOn: CalendarDate | null; error: NonNullable<TreatmentEndErrors['endedOn']> };

/** Formdaki bilgilerle arınma önizlemesi; tarih ya da süre geçersizse `null`. */
export type WithdrawalPreview = { kind: 'none' } | { kind: 'until'; date: string };

export type TreatmentHive = Pick<Hive, 'id' | 'businessId'>;

export interface TreatmentServiceDeps {
  treatments: Pick<TreatmentRepository, 'createMany' | 'getById' | 'update' | 'watchById'>;
  hives: Pick<HiveRepository, 'watchByBusiness'>;
  businesses: Pick<BusinessRepository, 'watchByOwner'>;
  referenceCache: Pick<ReferenceCacheRepository, 'watch' | 'parseItems'>;
  createId: () => string;
  clock: Clock;
}

/** Boş metin `null`; 0–365 arası tam sayı değilse `'invalid'`. */
function parseDays(text: string): number | null | 'invalid' {
  const trimmed = text.trim();
  if (trimmed === '') return null;
  if (!/^\d{1,3}$/.test(trimmed)) return 'invalid';
  const value = Number(trimmed);
  return value > 365 ? 'invalid' : value;
}

export function createTreatmentService(deps: TreatmentServiceDeps) {
  const today = (): CalendarDate => calendarDateOf(deps.clock.now());

  /** Bitiş günü: boş değil, geçerli, başlangıçtan önce ve bugünden sonra değil. */
  const checkEndedOn = (text: string, startedOn: CalendarDate | null): EndedOnCheck => {
    if (text.trim() === '') return { endedOn: null, error: 'required' };
    const endedOn = parseDisplayDate(text);
    if (endedOn === null) return { endedOn, error: 'invalid' };
    if (startedOn !== null && compareCalendarDates(endedOn, startedOn) < 0) {
      return { endedOn, error: 'before_start' };
    }
    if (compareCalendarDates(endedOn, today()) > 0) return { endedOn, error: 'future' };
    return { endedOn, error: null };
  };

  const validate = (values: TreatmentFormValues) => {
    const errors: TreatmentFormErrors = {};
    const startedOn = parseDisplayDate(values.startedOn);
    if (startedOn === null) errors.startedOn = 'invalid';
    else if (compareCalendarDates(startedOn, today()) > 0) errors.startedOn = 'future';
    let endedOn: CalendarDate | null = null;
    if (values.endedOn.trim() !== '') {
      const checked = checkEndedOn(values.endedOn, startedOn);
      endedOn = checked.endedOn;
      if (checked.error && checked.error !== 'required') errors.endedOn = checked.error;
    }
    const days = parseDays(values.withdrawalDays);
    if (days === null) errors.withdrawalDays = 'required';
    if (days === 'invalid') errors.withdrawalDays = 'invalid';
    return {
      errors,
      startedOn,
      endedOn,
      withdrawalDays: typeof days === 'number' ? days : null,
    };
  };

  // Canlı sorgular sarılmaz (bkz. ApiaryService): `useLiveQuery` sorgu bilgisine ihtiyaç duyar.
  const queries = {
    /** Kullanıcının işletmeleri (ilk işletme kullanılır). */
    watchBusinesses: (ownerId: string) => deps.businesses.watchByOwner(ownerId),
    /** İşletmenin kovanları (ilaçlanacaklar bunların içinden seçilir). */
    watchHives: (businessId: string) => deps.hives.watchByBusiness(businessId),
    /** Ürün listesinin canlı sorgusu; sonucu `toProducts` ile ürünlere çevrilir. */
    watchProducts: () => deps.referenceCache.watch(TREATMENT_PRODUCTS_TABLE),
    /**
     * Önbellek satırından ürünler. Ad `data.name`, arınma süresi `data.withdrawalDays`'tir.
     * Arınma süresi yalnızca birincil kaynakta doğrulanmış üründe (`reviewStatus: 'verified'`)
     * forma kopyalanır; ikincil kaynaktan ya da uzman onayı bekleyen değer gösterilmez, arıcı
     * etiketten elle girer (`docs/icerik/README.md`).
     */
    toProducts(rows: readonly { items: string }[]): TreatmentProduct[] {
      if (!rows[0]) return [];
      return deps.referenceCache.parseItems(rows[0].items).map((item) => {
        const days = item.data.withdrawalDays;
        const verified = item.data.reviewStatus === 'verified';
        return {
          code: item.code,
          name: typeof item.data.name === 'string' ? item.data.name : item.code,
          withdrawalDays:
            verified &&
            typeof days === 'number' &&
            Number.isInteger(days) &&
            days >= 0 &&
            days <= 365
              ? days
              : null,
        };
      });
    },
    /** Boş form: başlangıç bugün. */
    emptyForm: (): TreatmentFormValues => ({
      productCode: '',
      productName: null,
      startedOn: formatCalendarDate(today()),
      endedOn: '',
      dose: '',
      withdrawalDays: '',
      notes: '',
    }),
    /** Bal hasadının yapılmaması gereken son gün (`GG.AA.YYYY`) ya da "arınma yok". */
    withdrawalPreview(values: TreatmentFormValues): WithdrawalPreview | null {
      const { errors, startedOn, endedOn, withdrawalDays } = validate(values);
      if (startedOn === null || withdrawalDays === null || errors.endedOn) return null;
      const endsOn = withdrawalEndsOn({ startedOn, endedOn, withdrawalDays });
      return endsOn === null
        ? { kind: 'none' }
        : { kind: 'until', date: formatCalendarDate(endsOn) };
    },
    /** Tek ilaçlamanın canlı sorgusu (bitiş ekranı; silinmişse boş liste). */
    watchTreatment: (id: string) => deps.treatments.watchById(id),
    /** Listedeki ürünün adı; elle yazılmış ya da listede olmayan üründe kodun kendisi. */
    productNameOf: (products: readonly TreatmentProduct[], productCode: string): string =>
      products.find((product) => product.code === productCode)?.name ?? productCode,
    /** Boş bitiş formu: bitiş bugün. */
    emptyEndForm: (): TreatmentEndValues => ({ endedOn: formatCalendarDate(today()) }),
    /** Bitiş günü yazılınca arınma önizlemesi; gün geçersizse `null`. */
    endPreview(
      treatment: Pick<Treatment, 'startedOn' | 'withdrawalDays'>,
      values: TreatmentEndValues,
    ): WithdrawalPreview | null {
      const checked = checkEndedOn(values.endedOn, treatment.startedOn);
      if (checked.error !== null) return null;
      const endsOn = withdrawalEndsOn({ ...treatment, endedOn: checked.endedOn });
      return endsOn === null
        ? { kind: 'none' }
        : { kind: 'until', date: formatCalendarDate(endsOn) };
    },
  };

  const commands = withServiceErrors(
    {
      /** Her kovana bir ilaçlama kaydı; hepsi tek transaction'da (biri olmazsa hiçbiri olmaz). */
      create(hives: readonly TreatmentHive[], values: TreatmentFormValues): TreatmentSaveResult {
        const { errors, startedOn, endedOn, withdrawalDays } = validate(values);
        if (hives.length === 0) errors.form = 'no_hives';
        const now = deps.clock.now().toISOString();
        const records: Treatment[] = [];
        for (const hive of hives) {
          const parsed = treatmentSchema.safeParse({
            id: deps.createId(),
            businessId: hive.businessId,
            hiveId: hive.id,
            productCode: values.productCode,
            startedOn: startedOn ?? today(),
            endedOn: errors.endedOn ? null : endedOn,
            dose: values.dose,
            withdrawalDays: withdrawalDays ?? 0,
            notes: values.notes,
            createdAt: now,
            updatedAt: now,
            deletedAt: null,
          });
          if (parsed.success) {
            records.push(parsed.data);
            continue;
          }
          for (const issue of parsed.error.issues) {
            const field = issue.path[0];
            if (field === 'productCode') {
              errors.productCode = issue.code === 'too_big' ? 'too_long' : 'required';
            } else if ((field === 'dose' || field === 'notes') && issue.code === 'too_big') {
              errors[field] = 'too_long';
            } else throw new Error(`İlaçlama doğrulanamadı: ${String(field)} (${issue.code})`);
          }
        }
        if (Object.keys(errors).length > 0) return { ok: false, errors };
        const created = deps.treatments.createMany(
          records.map(({ createdAt: _c, updatedAt: _u, deletedAt: _d, ...record }) => record),
        );
        return { ok: true, treatments: created };
      },

      /** Süren ilaçlamaya bitiş günü yazar (kayıt yoksa, silinmişse ya da zaten bittiyse yazmaz). */
      end(treatmentId: string, values: TreatmentEndValues): TreatmentEndResult {
        const current = deps.treatments.getById(treatmentId);
        if (!current) return { ok: false, errors: { form: 'not_found' } };
        if (current.endedOn !== null) return { ok: false, errors: { form: 'already_ended' } };
        const checked = checkEndedOn(values.endedOn, current.startedOn);
        if (checked.error !== null) return { ok: false, errors: { endedOn: checked.error } };
        return {
          ok: true,
          treatment: deps.treatments.update(treatmentId, { endedOn: checked.endedOn }),
        };
      },
    },
    { feature: 'treatment' },
  );

  return { ...queries, ...commands };
}

export type TreatmentService = ReturnType<typeof createTreatmentService>;
