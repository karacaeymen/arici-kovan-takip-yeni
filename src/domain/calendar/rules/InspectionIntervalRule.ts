import { STALE_INSPECTION_DAYS } from '../../apiary/apiary-alerts';
import { RECENT_INSPECTION_DAYS } from '../../apiary/apiary-stats';
import type { Month } from '../../reference/reference-fields';
import {
  type CalendarDate,
  calendarDateOf,
  compareCalendarDates,
  type Timestamp,
} from '../../shared/timestamps';
import { addCalendarDays } from '../../treatment/withdrawal-period';
import type { RecommendationDraft } from '../Recommendation';
import type { Rule } from '../Rule';
import type { HiveRuleContext, RuleContext } from '../RuleContext';
import { daysBetween, laterOf, monthStart, seasonCalendar } from '../season';

// Düzenli kovan denetimi (TODO.md T4.5). Aktif mevsimde (`seasonCalendar(...).activeMonths`) her
// kovana, son denetiminden `INSPECTION_INTERVAL_DAYS` (14) gün sonra denetim önerir. Mevsim dışında
// (kışlatma, kritik ilkbahar) kovan açılmadığı için öneri yoktur. Mevsim ayları arılığın iklim
// profilinden; profil yoksa ya da ay boşsa `season.ts`'in ülke geneli ya da türetilmiş değerinden.
//
// Öneri takvimden değil kayıttan doğar: günü gelmeden gösterilmez (bugün ≥ `dueOn`), pencere sonu
// yoktur; kovan denetlenince yeni denetimin kimliğiyle yeni dönem başlar, eski öneri düşer.
// - Son denetim bu mevsimin ilk gününden önceyse (kıştan önce) gün mevsimin ilk gününe çekilir;
//   böylece mevsimin ilk günü aylar önceki bir tarih gecikmiş görünmez.
// - Hiç denetlenmemiş kovanda gün, kovanın eklendiği gün ile mevsimin ilk gününden sonraki olandır.
// - Öncelik: denetimsiz geçen süre `STALE_INSPECTION_DAYS` (21) güne ulaşınca yüksek (özet
//   panelinin "denetlenmedi" uyarısıyla aynı eşik); süre mevsimin ilk gününden önce sayılmaz.
// - `period`: son denetimin kimliği; hiç denetlenmemiş kovanda `none`.

export const INSPECTION_INTERVAL_DAYS = RECENT_INSPECTION_DAYS;
/** Hiç denetlenmemiş kovanın önerisinin dönemi. */
export const NEVER_INSPECTED_PERIOD = 'none';

/** Kayıtlı zaman damgasının cihazın yerel takvim günü (saat okumaz). */
const dayOf = (timestamp: Timestamp): CalendarDate => calendarDateOf(new Date(timestamp));

/** Bugünün içinde olduğu aktif mevsimin ilk günü; mevsim yıl sonunu aşıyorsa geçen yıldan. */
function seasonStartDay(context: RuleContext, seasonStartMonth: Month): CalendarDate {
  const year = context.month >= seasonStartMonth ? context.year : context.year - 1;
  return monthStart(year, seasonStartMonth);
}

function evaluateHive(
  { hive, inspections }: HiveRuleContext,
  today: CalendarDate,
  seasonStart: CalendarDate,
): RecommendationDraft[] {
  const last = inspections[0];
  const lastOn = last ? dayOf(last.inspectedAt) : null;
  /** Denetimsiz sürenin başladığı gün: son denetim (yoksa eklenme günü), en erken mevsim başı. */
  const since = laterOf(lastOn ?? dayOf(hive.createdAt), seasonStart);
  const dueOn =
    lastOn === null ? since : laterOf(addCalendarDays(lastOn, INSPECTION_INTERVAL_DAYS), since);
  if (compareCalendarDates(today, dueOn) < 0) return [];

  return [
    {
      hiveId: hive.id,
      period: last?.id ?? NEVER_INSPECTED_PERIOD,
      dueOn,
      windowEndsOn: null,
      priority: daysBetween(since, today) >= STALE_INSPECTION_DAYS ? 'high' : 'normal',
      title: { key: 'calendar.rules.inspectionDue.title', params: { hiveNumber: hive.number } },
      reason:
        lastOn === null
          ? { key: 'calendar.rules.inspectionDue.neverInspected', params: {} }
          : {
              key: 'calendar.rules.inspectionDue.lastInspected',
              params: { days: daysBetween(lastOn, today), lastInspectedOn: lastOn },
            },
    },
  ];
}

export const inspectionIntervalRule: Rule = {
  id: 'inspection-due',
  kind: 'inspection',
  evaluate(context) {
    const season = seasonCalendar(context.reference.climateProfile?.data ?? null);
    if (!season.activeMonths.includes(context.month)) return [];
    const seasonStart = seasonStartDay(context, season.seasonStartMonth);
    return context.hives.flatMap((entry) => evaluateHive(entry, context.today, seasonStart));
  },
};
