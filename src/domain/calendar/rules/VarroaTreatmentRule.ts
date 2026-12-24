import type { Inspection } from '../../entities/inspection';
import { varroaLevel, varroaRatePercent } from '../../inspection/varroa-rate';
import { isMonthInRanges, type MonthRange } from '../../reference/reference-fields';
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
import { daysBetween, laterOf, seasonCalendar, upcomingWindow } from '../season';

// Yüksek varroa (TODO.md T4.5). Kovanın en yeni varroa ölçümü yüksekse (`varroaLevel` = high, yüz
// arıda 3 akar ve üstü) varroa mücadelesinin planlanmasını önerir. Ürün ya da doz önerilmez;
// uygulama etiketteki talimata göre yapılır.
//
// - Ölçüm: oranı hesaplanabilen (`varroaRatePercent`) en yeni denetim. Yapışkan tablada örnek arı
//   sayısı olmadığı için oran yoktur; o denetim atlanır, önceki oranlı ölçüm geçerli kalır. Daha
//   yeni ölçüm yüksek değilse öneri düşer.
// - Öneri ölçümden doğar: önerilen gün ölçüm günüdür, pencere sonu yoktur. Ölçüm
//   `MAX_MEASUREMENT_AGE_DAYS` (60) günden eskiyse öneri düşer; yeni ölçüm gerekir.
// - Ölçüm günü ya da sonrasında başlamış bir ilaçlama varsa öneri yoktur.
// - Bugün ana akım ayındaysa (profilin `mainFlowMonths`'u) akımda ilaç kullanılmaz: gün, akımın
//   bittiği günün ertesine kayar (art arda akımlar birlikte atlanır, yıl sonunu aşan akım ertesi
//   yıl biter). Ana akım bilinmiyorsa (profil yok ya da ay boş) gün kaydırılmaz.
// - Öncelik yüksek; `period`: ölçümün yapıldığı denetimin kimliği (gün kaysa da aynı kalır).

export const MAX_MEASUREMENT_AGE_DAYS = 60;

/** Kayıtlı zaman damgasının cihazın yerel takvim günü (saat okumaz). */
const dayOf = (timestamp: Timestamp): CalendarDate => calendarDateOf(new Date(timestamp));

interface Measurement {
  inspection: Inspection;
  rate: number;
}

/** Oranı hesaplanabilen en yeni ölçüm (denetimler en yeni önce). */
function latestMeasurement(inspections: readonly Inspection[]): Measurement | null {
  for (const inspection of inspections) {
    const rate = varroaRatePercent(inspection.varroaMiteCount, inspection.varroaSampleSize);
    if (rate !== null) return { inspection, rate };
  }
  return null;
}

/** Bugün ana akımdaysa akımın (art arda akımlar dahil) bittiği günün ertesi; değilse `null`. */
function dayAfterFlow(today: CalendarDate, flows: readonly MonthRange[]): CalendarDate | null {
  let day = today;
  for (let step = 0; step < flows.length; step += 1) {
    const flow = flows.find((range) => isMonthInRanges(Number(day.slice(5, 7)), [range]));
    if (!flow) break;
    day = addCalendarDays(upcomingWindow(day, flow).windowEndsOn, 1);
  }
  return day === today ? null : day;
}

function evaluateHive(
  { hive, inspections, treatments }: HiveRuleContext,
  today: CalendarDate,
  afterFlow: CalendarDate | null,
): RecommendationDraft[] {
  const measurement = latestMeasurement(inspections);
  if (!measurement || varroaLevel(measurement.rate) !== 'high') return [];
  const measuredOn = dayOf(measurement.inspection.inspectedAt);
  if (daysBetween(measuredOn, today) > MAX_MEASUREMENT_AGE_DAYS) return [];
  if (treatments.some((treatment) => compareCalendarDates(treatment.startedOn, measuredOn) >= 0)) {
    return [];
  }

  const params = { rate: measurement.rate, measuredOn };
  return [
    {
      hiveId: hive.id,
      period: measurement.inspection.id,
      dueOn: afterFlow === null ? measuredOn : laterOf(afterFlow, measuredOn),
      windowEndsOn: null,
      priority: 'high',
      title: { key: 'calendar.rules.varroaHigh.title', params: { hiveNumber: hive.number } },
      reason:
        afterFlow === null
          ? { key: 'calendar.rules.varroaHigh.measured', params }
          : { key: 'calendar.rules.varroaHigh.afterFlow', params },
    },
  ];
}

export const varroaTreatmentRule: Rule = {
  id: 'varroa-high',
  kind: 'treatment',
  evaluate(context) {
    const { mainFlowMonths } = seasonCalendar(context.reference.climateProfile?.data ?? null);
    const afterFlow = dayAfterFlow(context.today, mainFlowMonths);
    return context.hives.flatMap((entry) => evaluateHive(entry, context.today, afterFlow));
  },
};
