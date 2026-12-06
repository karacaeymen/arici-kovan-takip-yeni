import type { HiveRepository } from '../../../data/repositories/HiveRepository';
import type { QueenRepository } from '../../../data/repositories/QueenRepository';
import type { Hive } from '../../../domain/entities/hive';
import {
  type Queen,
  type QueenEndReason,
  queenEndReasonSchema,
  type QueenOrigin,
  queenSchema,
} from '../../../domain/entities/queen';
import {
  type BirthYearError,
  currentYear,
  parseBirthYear,
  queenAgeYears,
} from '../../../domain/queen/queen-age';
import {
  type QueenColor,
  queenColorForYear,
  queenMarkColor,
  queenYearLabel,
} from '../../../domain/queen/queen-color';
import {
  type CalendarDate,
  calendarDateOf,
  compareCalendarDates,
  parseDisplayDate,
} from '../../../domain/shared/timestamps';
import type { Clock } from '../../../lib/clock';
import { formatCalendarDate } from '../../../lib/format';
import { withServiceErrors } from '../../../lib/observability/withServiceErrors';

// Kraliçe takibi (TODO.md T2.5). Bir kovanın kraliçe geçmişi kayıtlardan oluşur; bitiş tarihi
// olmayan kayıt şu anki kraliçedir. Yeni kraliçe eklenince önceki kraliçe aynı günle kapatılır.
// Renk ve yaş saf domain hesaplarıdır; "bugün" ve "bu yıl" enjekte edilen `Clock`'tan gelir.

export interface QueenFormValues {
  /** Dört haneli yıl; boş = bilinmiyor. */
  birthYear: string;
  isMarked: boolean;
  origin: QueenOrigin;
  /** Kovana verildiği gün, `GG.AA.YYYY`. */
  introducedOn: string;
  notes: string;
  /** Kovanda kraliçe varsa ona ne olduğu (yenisi verilince kapatılır). */
  previousEndReason: QueenEndReason;
}

export interface QueenFormErrors {
  birthYear?: BirthYearError;
  introducedOn?: 'invalid' | 'future' | 'before_current';
  notes?: 'too_long';
}

export type QueenSaveResult = { ok: true; queen: Queen } | { ok: false; errors: QueenFormErrors };

/** Kraliçenin ekleneceği kovan. */
export type QueenHive = Pick<Hive, 'id' | 'businessId'>;

/** Ekranda gösterilecek hesaplanmış bilgiler. */
export interface QueenSummary {
  queen: Queen;
  /** Diskin rengi; işaretsiz ya da yılı bilinmiyorsa `null`. */
  color: QueenColor | null;
  /** Doğum yılının rengi (işaretsiz olsa da); yıl bilinmiyorsa `null`. */
  yearColor: QueenColor | null;
  yearLabel: string | null;
  ageYears: number | null;
}

export interface QueenServiceDeps {
  queens: Pick<QueenRepository, 'create' | 'update' | 'watchByHive' | 'getCurrentForHive'>;
  hives: Pick<HiveRepository, 'watchById'>;
  createId: () => string;
  clock: Clock;
}

export function createQueenService(deps: QueenServiceDeps) {
  const today = (): CalendarDate => calendarDateOf(deps.clock.now());

  const validate = (hiveId: string, values: QueenFormValues) => {
    const errors: QueenFormErrors = {};
    const birth = parseBirthYear(values.birthYear, deps.clock);
    if (!birth.ok) errors.birthYear = birth.error;
    const introducedOn = parseDisplayDate(values.introducedOn);
    const current = deps.queens.getCurrentForHive(hiveId);
    if (introducedOn === null) errors.introducedOn = 'invalid';
    else if (compareCalendarDates(introducedOn, today()) > 0) errors.introducedOn = 'future';
    else if (current && compareCalendarDates(introducedOn, current.introducedOn) < 0) {
      errors.introducedOn = 'before_current';
    }
    return { errors, birthYear: birth.ok ? birth.year : null, introducedOn, current };
  };

  // Canlı sorgular sarılmaz (bkz. ApiaryService): `useLiveQuery` sorgu bilgisine ihtiyaç duyar.
  const queries = {
    /** Kraliçesi gösterilen kovan (silinmişse boş liste). */
    watchHive: (hiveId: string) => deps.hives.watchById(hiveId),
    /** Kovanın kraliçe kayıtları, en yeniden eskiye. */
    watchHistory: (hiveId: string) => deps.queens.watchByHive(hiveId),
    /** Kraliçenin rengi, kısa yılı ve yaşı. */
    summarize: (queen: Queen): QueenSummary => ({
      queen,
      color: queenMarkColor(queen),
      yearColor: queen.birthYear === null ? null : queenColorForYear(queen.birthYear),
      yearLabel: queenYearLabel(queen.birthYear),
      ageYears: queenAgeYears(queen.birthYear, deps.clock),
    }),
    /** Bu yıl doğan kraliçelerin rengi (formda ipucu olarak). */
    thisYearColor: (): QueenColor => queenColorForYear(currentYear(deps.clock)),
  };

  const commands = withServiceErrors(
    {
      /** Boş form: veriliş tarihi bugün. */
      emptyForm(): QueenFormValues {
        return {
          birthYear: '',
          isMarked: false,
          origin: 'unknown',
          introducedOn: formatCalendarDate(today()),
          notes: '',
          previousEndReason: 'replaced',
        };
      },

      /** Yeni kraliçe ekler; kovanda kraliçe varsa onu veriliş günüyle ve seçilen nedenle kapatır. */
      add(hive: QueenHive, values: QueenFormValues): QueenSaveResult {
        const { errors, birthYear, introducedOn, current } = validate(hive.id, values);
        const now = deps.clock.now().toISOString();
        const parsed = queenSchema.safeParse({
          id: deps.createId(),
          businessId: hive.businessId,
          hiveId: hive.id,
          birthYear,
          isMarked: values.isMarked,
          origin: values.origin,
          introducedOn: introducedOn ?? today(),
          endedOn: null,
          endReason: null,
          notes: values.notes,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
        });
        if (!parsed.success) {
          for (const issue of parsed.error.issues) {
            if (issue.path[0] === 'notes' && issue.code === 'too_big') errors.notes = 'too_long';
            else throw new Error(`Kraliçe doğrulanamadı: ${String(issue.path[0])} (${issue.code})`);
          }
        }
        if (!parsed.success || introducedOn === null || Object.keys(errors).length > 0) {
          return { ok: false, errors };
        }
        // Önce eski kraliçe kapatılır: yazma yarıda kalırsa kovan "kraliçesiz" görünür, iki
        // kraliçeli değil; arıcı yeniden kaydeder.
        if (current) {
          deps.queens.update(current.id, {
            endedOn: introducedOn,
            endReason: queenEndReasonSchema.parse(values.previousEndReason),
          });
        }
        const queen = parsed.data;
        return {
          ok: true,
          queen: deps.queens.create({
            id: queen.id,
            businessId: queen.businessId,
            hiveId: queen.hiveId,
            birthYear: queen.birthYear,
            isMarked: queen.isMarked,
            origin: queen.origin,
            introducedOn: queen.introducedOn,
            endedOn: queen.endedOn,
            endReason: queen.endReason,
            notes: queen.notes,
          }),
        };
      },

      /** Kovanın kraliçesini bugünle kapatır (öldü, oğul verdi…): kovan kraliçesiz kalır. */
      endCurrent(hiveId: string, reason: QueenEndReason): Queen | null {
        const current = deps.queens.getCurrentForHive(hiveId);
        if (!current) return null;
        const day = today();
        const endedOn =
          compareCalendarDates(day, current.introducedOn) < 0 ? current.introducedOn : day;
        return deps.queens.update(current.id, {
          endedOn,
          endReason: queenEndReasonSchema.parse(reason),
        });
      },
    },
    { feature: 'queen' },
  );

  return { ...queries, ...commands };
}

export type QueenService = ReturnType<typeof createQueenService>;
