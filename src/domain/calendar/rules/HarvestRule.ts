import type { Treatment } from '../../entities/treatment';
import type { MonthRange } from '../../reference/reference-fields';
import { type CalendarDate, compareCalendarDates } from '../../shared/timestamps';
import { addCalendarDays, withdrawalEndsOn } from '../../treatment/withdrawal-period';
import type { RecommendationDraft } from '../Recommendation';
import type { Rule } from '../Rule';
import type { HiveRuleContext, RuleContext } from '../RuleContext';
import { type DateWindow, isWithinLead, laterOf, rangeWindow, seasonCalendar } from '../season';

// Bal sağımı (TODO.md T4.5). Her ana akım aralığı (`seasonCalendar(...).mainFlowMonths`) için,
// akımın sonunda her kovana bal sağımını önerir. Ana akım bilinmiyorsa (profil yoksa da) öneri
// yoktur.
//
// Pencere akımın bittiği güne göredir: öneri bitişten 7 gün önce (akım sonu, sırlı çerçeveler
// kontrol edilmeye başlanır), pencere bitişten 30 gün sonra biter. Sağım akımdan sonra olduğu
// için `upcomingWindow` değil, bu yıl ve geçen yıl başlayan akımların penceresi (`rangeWindow`)
// denenir; böylece akım bitince pencere ertesi yıla atlamaz.
//
// Arınma: kovanın ilaçlamalarından arınma süresi (`withdrawalEndsOn`; bitiş günü boşsa
// başlangıçtan sayılan alt sınır) sağım penceresiyle kesişen varsa öneri arınmanın son gününün
// ertesine kayar ve gerekçe arınmanın bittiği günü söyler; bu, pencerenin sonunu geçerse pencere
// yeni günden 14 gün sonra biter. Kayan öneri, akımın penceresinin `LEAD_DAYS` öncesinden yeni
// pencerenin sonuna kadar görünür; arıcı sağımın neden ertelendiğini görür.
//
// Kovanda akımın başladığı günden bugüne kadar bir sağım kaydı varsa öneri yoktur.
// `period` akımın başladığı yıl ve ayıdır (`2027-6`): her akım her yıl bir kez önerilir.

/** Akımın bitişinden kaç gün önce sağım önerilir (sırlı çerçeveler kontrol edilir). */
export const HARVEST_BEFORE_FLOW_END_DAYS = 7;
/** Akımın bitişinden kaç gün sonra sağım penceresi kapanır. */
export const HARVEST_AFTER_FLOW_END_DAYS = 30;
/** Arınma yüzünden pencerenin dışına kayan sağımın penceresi (gün). */
export const POSTPONED_HARVEST_WINDOW_DAYS = 14;

const KEY = 'calendar.rules.harvest';

/** Arınma süresi pencereyle kesişen ilaçlamaların en geç arınma son günü; yoksa `null`. */
function withdrawalBlocking(
  treatments: readonly Treatment[],
  window: DateWindow,
): CalendarDate | null {
  let latest: CalendarDate | null = null;
  for (const treatment of treatments) {
    const endsOn = withdrawalEndsOn(treatment);
    if (endsOn === null) continue;
    if (compareCalendarDates(treatment.startedOn, window.windowEndsOn) > 0) continue;
    if (compareCalendarDates(endsOn, window.dueOn) < 0) continue;
    latest = latest === null ? endsOn : laterOf(latest, endsOn);
  }
  return latest;
}

function harvestDraft(
  context: RuleContext,
  { hive, treatments, harvests }: HiveRuleContext,
  range: MonthRange,
  flowYear: number,
): RecommendationDraft | null {
  const flow = rangeWindow(flowYear, range);
  const base: DateWindow = {
    dueOn: addCalendarDays(flow.windowEndsOn, -HARVEST_BEFORE_FLOW_END_DAYS),
    windowEndsOn: addCalendarDays(flow.windowEndsOn, HARVEST_AFTER_FLOW_END_DAYS),
  };
  const blockedUntil = withdrawalBlocking(treatments, base);
  let { dueOn, windowEndsOn } = base;
  if (blockedUntil !== null) {
    dueOn = laterOf(dueOn, addCalendarDays(blockedUntil, 1));
    if (compareCalendarDates(dueOn, windowEndsOn) > 0) {
      windowEndsOn = addCalendarDays(dueOn, POSTPONED_HARVEST_WINDOW_DAYS);
    }
  }
  if (!isWithinLead(context.today, { dueOn: base.dueOn, windowEndsOn })) return null;

  const harvested = harvests.some(
    (h) =>
      compareCalendarDates(h.harvestedOn, flow.dueOn) >= 0 &&
      compareCalendarDates(h.harvestedOn, context.today) <= 0,
  );
  if (harvested) return null;

  return {
    hiveId: hive.id,
    period: `${flowYear}-${range.from}`,
    dueOn,
    windowEndsOn,
    priority: 'normal',
    title: { key: `${KEY}.title`, params: { hive: hive.number } },
    reason:
      blockedUntil !== null
        ? { key: `${KEY}.withdrawal`, params: { withdrawalEndsOn: blockedUntil } }
        : { key: `${KEY}.afterFlow`, params: { flowEndsOn: flow.windowEndsOn } },
  };
}

export const harvestRule: Rule = {
  id: 'honey-harvest',
  kind: 'harvest',
  evaluate(context) {
    const { mainFlowMonths } = seasonCalendar(context.reference.climateProfile?.data ?? null);
    const drafts: RecommendationDraft[] = [];
    for (const hiveContext of context.hives) {
      for (const range of mainFlowMonths) {
        for (const flowYear of [context.year - 1, context.year]) {
          const draft = harvestDraft(context, hiveContext, range, flowYear);
          if (draft) drafts.push(draft);
        }
      }
    }
    return drafts;
  },
};
