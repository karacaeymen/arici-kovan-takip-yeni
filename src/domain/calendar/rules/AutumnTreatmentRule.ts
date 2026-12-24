import { type CalendarDate, compareCalendarDates } from '../../shared/timestamps';
import { addCalendarDays } from '../../treatment/withdrawal-period';
import type { RecommendationDraft } from '../Recommendation';
import type { Rule } from '../Rule';
import {
  type DateWindow,
  isWithinLead,
  monthEnd,
  monthStart,
  rangeWindow,
  type SeasonCalendar,
  seasonCalendar,
} from '../season';

// Sonbahar varroa mücadelesi (TODO.md T4.5). Bal akımı bitince arılığın tamamı için sonbahar
// varroa mücadelesini planlamayı önerir; ürün ya da doz önerilmez, gerekçe etiketteki talimata
// yönlendirir.
//
// Pencere mevsim takviminden (`seasonCalendar`) gelir: öneri son ana akımın bittiği günün ertesi
// günüdür (ana akım bilinmiyorsa, profil yokken de, `autumnCareStartMonth`'un ilk günü). Pencere
// `autumnCareStartMonth`'un son günü biter; sonbahar bakımı ayı akımın bittiği ayla aynı ya da
// ondan önceyse (o ayın sonu önerilen günden önce kalırsa) pencere önerilen günün ayıdır. Yıl
// sonunu aşan akım `rangeWindow` ile hesaplanır (Ege: akım Ağustos–Kasım → 1–31 Aralık).
//
// Öneri `LEAD_DAYS` gün önce görünür, pencere bitince kaybolur. Arılıkta aktif kovan yoksa ya da
// her aktif kovanda önerilen günün 30 gün öncesinde ya da sonrasında başlamış bir ilaçlama varsa
// (akımın hemen ardından ilaçlanmış) öneri yoktur.
// `period` önerilen günün yılıdır: her yıl bir kez önerilir.

/** Önerilen günden kaç gün önce başlayan ilaçlama bu sonbaharın ilaçlaması sayılır. */
export const AUTUMN_TREATMENT_SLACK_DAYS = 30;

const KEY = 'calendar.rules.autumnTreatment';

interface AutumnWindow extends DateWindow {
  /** Son ana akımın bittiği gün; akım bilinmiyorsa `null`. */
  flowEndsOn: CalendarDate | null;
}

const yearOf = (date: CalendarDate) => Number(date.slice(0, 4));
const monthOf = (date: CalendarDate) => Number(date.slice(5, 7));

/** `year` yılında başlayan son ana akımın (akım yoksa o yılın sonbahar bakımının) penceresi. */
function autumnWindow(calendar: SeasonCalendar, year: number): AutumnWindow {
  const lastFlow = calendar.mainFlowMonths[calendar.mainFlowMonths.length - 1];
  const flowEndsOn = lastFlow ? rangeWindow(year, lastFlow).windowEndsOn : null;
  const dueOn = flowEndsOn
    ? addCalendarDays(flowEndsOn, 1)
    : monthStart(year, calendar.autumnCareStartMonth);
  const careEndsOn = monthEnd(yearOf(dueOn), calendar.autumnCareStartMonth);
  const windowEndsOn =
    compareCalendarDates(careEndsOn, dueOn) >= 0
      ? careEndsOn
      : monthEnd(yearOf(dueOn), monthOf(dueOn));
  return { dueOn, windowEndsOn, flowEndsOn };
}

export const autumnTreatmentRule: Rule = {
  id: 'autumn-varroa-treatment',
  kind: 'treatment',
  evaluate(context) {
    if (context.hives.length === 0) return [];
    const calendar = seasonCalendar(context.reference.climateProfile?.data ?? null);
    const drafts: RecommendationDraft[] = [];
    for (const year of [context.year - 1, context.year, context.year + 1]) {
      const window = autumnWindow(calendar, year);
      if (!isWithinLead(context.today, window)) continue;

      const treatedSince = addCalendarDays(window.dueOn, -AUTUMN_TREATMENT_SLACK_DAYS);
      const allTreated = context.hives.every(({ treatments }) =>
        treatments.some((t) => compareCalendarDates(t.startedOn, treatedSince) >= 0),
      );
      if (allTreated) continue;

      drafts.push({
        hiveId: null,
        period: String(yearOf(window.dueOn)),
        dueOn: window.dueOn,
        windowEndsOn: window.windowEndsOn,
        priority: 'normal',
        title: { key: `${KEY}.title` },
        reason: window.flowEndsOn
          ? { key: `${KEY}.afterFlow`, params: { flowEndsOn: window.flowEndsOn } }
          : { key: `${KEY}.autumnCare` },
      });
    }
    return drafts;
  },
};
