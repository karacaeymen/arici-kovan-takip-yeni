import type { BusinessRepository } from '../../../data/repositories/BusinessRepository';
import type { FeedingRepository } from '../../../data/repositories/FeedingRepository';
import type { HiveRepository } from '../../../data/repositories/HiveRepository';
import {
  type Feeding,
  feedingSchema,
  type FeedType,
  type FeedUnit,
} from '../../../domain/entities/feeding';
import type { Hive } from '../../../domain/entities/hive';
import {
  defaultFeedUnit,
  type FeedAmountError,
  feedingTotal,
  parseFeedAmount,
} from '../../../domain/feeding/feeding-amount';
import {
  type CalendarDate,
  calendarDateOf,
  compareCalendarDates,
  parseDisplayDate,
} from '../../../domain/shared/timestamps';
import type { Clock } from '../../../lib/clock';
import { formatCalendarDate } from '../../../lib/format';
import { withServiceErrors } from '../../../lib/observability/withServiceErrors';

// Besleme kaydı (TODO.md T3.4): seçilen her kovana aynı besin, aynı miktar ve aynı gün yazılır.
// Kovan başına bir kayıt oluşur; hepsi tek transaction'da eklenir (biri olmazsa hiçbiri olmaz).
// Miktar ayrıştırma ve toplam saf domain fonksiyonlarıdır; "bugün" enjekte edilen `Clock`'tan gelir.

export interface FeedingFormValues {
  feedType: FeedType | null;
  /** Kovan başına miktar (metin alanı; "1,5" gibi). */
  amount: string;
  unit: FeedUnit;
  /** Besleme günü, `GG.AA.YYYY`. */
  fedOn: string;
  notes: string;
}

export interface FeedingFormErrors {
  feedType?: 'required';
  amount?: FeedAmountError;
  fedOn?: 'invalid' | 'future';
  notes?: 'too_long';
  /** Beslenecek kovan yok. */
  form?: 'no_hives';
}

export type FeedingSaveResult =
  { ok: true; feedings: Feeding[] } | { ok: false; errors: FeedingFormErrors };

/** "12 kovan × 1,5 L = 18 L" satırı için. */
export interface FeedingTotal {
  hiveCount: number;
  amountPerHive: number;
  unit: FeedUnit;
  total: number;
}

export type FeedingHive = Pick<Hive, 'id' | 'businessId'>;

export interface FeedingServiceDeps {
  feedings: Pick<FeedingRepository, 'createMany'>;
  hives: Pick<HiveRepository, 'watchByBusiness'>;
  businesses: Pick<BusinessRepository, 'watchByOwner'>;
  createId: () => string;
  clock: Clock;
}

export function createFeedingService(deps: FeedingServiceDeps) {
  const today = (): CalendarDate => calendarDateOf(deps.clock.now());

  // Canlı sorgular sarılmaz (bkz. ApiaryService): `useLiveQuery` sorgu bilgisine ihtiyaç duyar.
  const queries = {
    /** Kullanıcının işletmesi (kovanlar işletmeye göre okunur). */
    watchBusinesses: (ownerId: string) => deps.businesses.watchByOwner(ownerId),
    /** İşletmenin kovanları, numaraya göre. */
    watchHives: (businessId: string) => deps.hives.watchByBusiness(businessId),
    /** Boş form: tarih bugün, birim şurup için litre. */
    emptyForm: (): FeedingFormValues => ({
      feedType: null,
      amount: '',
      unit: defaultFeedUnit('sugar_syrup'),
      fedOn: formatCalendarDate(today()),
      notes: '',
    }),
    /** Besin tipine göre önerilen birim. */
    unitFor: (feedType: FeedType): FeedUnit => defaultFeedUnit(feedType),
    /** Toplam miktar; miktar yazılmamış ya da hatalıysa `null`. */
    total(hiveCount: number, values: FeedingFormValues): FeedingTotal | null {
      const parsed = parseFeedAmount(values.amount);
      if (!parsed.ok || hiveCount === 0) return null;
      return {
        hiveCount,
        amountPerHive: parsed.amount,
        unit: values.unit,
        total: feedingTotal(hiveCount, parsed.amount),
      };
    },
  };

  const commands = withServiceErrors(
    {
      /** Seçilen kovanların her birine bir besleme kaydı yazar (tek transaction). */
      record(hives: readonly FeedingHive[], values: FeedingFormValues): FeedingSaveResult {
        const errors: FeedingFormErrors = {};
        if (hives.length === 0) errors.form = 'no_hives';
        if (values.feedType === null) errors.feedType = 'required';
        const amount = parseFeedAmount(values.amount);
        if (!amount.ok) errors.amount = amount.error;
        const fedOn = parseDisplayDate(values.fedOn);
        if (fedOn === null) errors.fedOn = 'invalid';
        else if (compareCalendarDates(fedOn, today()) > 0) errors.fedOn = 'future';

        const now = deps.clock.now().toISOString();
        const records: Feeding[] = [];
        for (const hive of hives) {
          const parsed = feedingSchema.safeParse({
            id: deps.createId(),
            businessId: hive.businessId,
            hiveId: hive.id,
            fedOn: fedOn ?? '',
            feedType: values.feedType ?? '',
            amount: amount.ok ? amount.amount : 0,
            unit: values.unit,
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
            if (field === 'notes' && issue.code === 'too_big') errors.notes = 'too_long';
            else if (field !== 'fedOn' && field !== 'feedType' && field !== 'amount') {
              throw new Error(`Besleme doğrulanamadı: ${String(field)} (${issue.code})`);
            }
          }
        }
        if (Object.keys(errors).length > 0) return { ok: false, errors };
        const inputs = records.map(
          ({ createdAt: _c, updatedAt: _u, deletedAt: _d, ...record }) => record,
        );
        return { ok: true, feedings: deps.feedings.createMany(inputs) };
      },
    },
    { feature: 'feeding' },
  );

  return { ...queries, ...commands };
}

export type FeedingService = ReturnType<typeof createFeedingService>;
