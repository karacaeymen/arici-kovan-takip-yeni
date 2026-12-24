import {
  type CalendarDate,
  calendarDateOf,
  compareCalendarDates,
  type Timestamp,
} from '../../shared/timestamps';
import { addCalendarDays } from '../../treatment/withdrawal-period';
import type { RecommendationDraft } from '../Recommendation';
import type { Rule } from '../Rule';
import type { HiveRuleContext } from '../RuleContext';

// Kraliçe takibi (TODO.md T4.5). Kovanın en yeni denetiminde kraliçe sorunu yazıldıysa takip önerir:
// - "kraliçesiz" (`queenless`): hemen, yüksek öncelikle kraliçe ya da yumurtalı çerçeve verilmesi;
// - "kraliçe görülmedi" (`not_seen`): `NOT_SEEN_RECHECK_DAYS` (7) gün sonra yumurta ve kraliçenin
//   yeniden kontrolü (normal öncelik; kraliçe görülmemesi tek başına kraliçesizlik değildir).
// Yalnızca en yeni denetime bakılır: sonraki denetimde kraliçe ya da yumurta görülürse öneri düşer.
//
// Öneri kayıttan doğar ve denetim gününden `FOLLOW_UP_DAYS` (30) gün sonrasına kadar (dahil)
// görünür; `windowEndsOn` bu gündür. Denetim günü ya da sonrasında kovana kraliçe verildiyse
// (şu anki kraliçenin `introducedOn`'u) öneri yoktur. İklim profili kullanılmaz.
// `period`: denetimin kimliği.

export const NOT_SEEN_RECHECK_DAYS = 7;
export const FOLLOW_UP_DAYS = 30;

/** Kayıtlı zaman damgasının cihazın yerel takvim günü (saat okumaz). */
const dayOf = (timestamp: Timestamp): CalendarDate => calendarDateOf(new Date(timestamp));

function evaluateHive(
  { hive, queen, inspections }: HiveRuleContext,
  today: CalendarDate,
): RecommendationDraft[] {
  const latest = inspections[0];
  if (!latest || (latest.queenStatus !== 'queenless' && latest.queenStatus !== 'not_seen')) {
    return [];
  }
  const inspectedOn = dayOf(latest.inspectedAt);
  if (queen && compareCalendarDates(queen.introducedOn, inspectedOn) >= 0) return [];
  const windowEndsOn = addCalendarDays(inspectedOn, FOLLOW_UP_DAYS);
  if (compareCalendarDates(today, windowEndsOn) > 0) return [];

  const queenless = latest.queenStatus === 'queenless';
  return [
    {
      hiveId: hive.id,
      period: latest.id,
      dueOn: queenless ? inspectedOn : addCalendarDays(inspectedOn, NOT_SEEN_RECHECK_DAYS),
      windowEndsOn,
      priority: queenless ? 'high' : 'normal',
      title: { key: 'calendar.rules.queenlessFollowUp.title', params: { hiveNumber: hive.number } },
      reason: {
        key: queenless
          ? 'calendar.rules.queenlessFollowUp.queenless'
          : 'calendar.rules.queenlessFollowUp.notSeen',
        params: { inspectedOn },
      },
    },
  ];
}

export const queenlessRule: Rule = {
  id: 'queenless-follow-up',
  kind: 'queen',
  evaluate: (context) => context.hives.flatMap((entry) => evaluateHive(entry, context.today)),
};
