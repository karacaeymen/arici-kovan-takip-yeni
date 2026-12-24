import type { Treatment } from '../../entities/treatment';
import { isVerified } from '../../reference/reference-fields';
import { type CalendarDate, compareCalendarDates } from '../../shared/timestamps';
import { addCalendarDays } from '../../treatment/withdrawal-period';
import type { RecommendationDraft } from '../Recommendation';
import type { Rule } from '../Rule';
import type { RuleContext } from '../RuleContext';
import { LEAD_DAYS } from '../season';

// İlacı kovandan çıkarma (TODO.md T4.5). Bitiş günü girilmemiş (şeridi hâlâ kovanda) her
// ilaçlama için, ilacın kovandan çıkarılacağı günü önerir. Kovan başına, ilaçlama başına bir
// öneridir.
//
// Süre ürünün etiketinden gelir: ilaçlamanın `productCode`'u referans ilaç ürünlerinde aranır;
// ürün doğrulanmışsa (`isVerified`) ve `treatmentDays` doluysa öneri başlangıç + `min` günü,
// pencere başlangıç + `max` günü biter. Ürün bulunamazsa, doğrulanmamışsa ya da süre etikette
// yoksa altı hafta (`DEFAULT_TREATMENT_DAYS`) varsayılır, pencere sonu boştur ve gerekçe süreyi
// etiketten kontrol etmeyi söyler. Doz ya da ürün önerilmez; ad yalnızca hangi ilaçlama olduğunu
// söyler (referans adı; bulunamazsa kayıttaki elle yazılmış ürün metni `productCode`).
//
// Öneri günden `LEAD_DAYS` gün önce görünür ve ilaçlamaya bitiş günü yazılana kadar kalır:
// kovanda unutulan şerit akarın direnç kazanmasına ve balın kirlenmesine yol açar. Pencere sonu
// (pencere yoksa önerilen gün) geçince öncelik yüksektir.
// `period` ilaçlamanın kimliğidir: her ilaçlama bir kez önerilir.

/** Ürünün kovanda kalma süresi bilinmiyorsa varsayılan (6 hafta). */
export const DEFAULT_TREATMENT_DAYS = 42;

interface RemovalSchedule {
  dueOn: CalendarDate;
  windowEndsOn: CalendarDate | null;
  product: string;
  reason: NonNullable<RecommendationDraft['reason']>;
}

const KEY = 'calendar.rules.treatmentFollowUp';

function scheduleOf(treatment: Treatment, context: RuleContext): RemovalSchedule {
  const { startedOn, productCode } = treatment;
  const product = context.reference.treatmentProducts.find((p) => p.code === productCode);
  const days = product && isVerified(product.data) ? product.data.treatmentDays : null;
  const name = product?.data.name ?? productCode;
  if (days === null) {
    return {
      dueOn: addCalendarDays(startedOn, DEFAULT_TREATMENT_DAYS),
      windowEndsOn: null,
      product: name,
      reason: { key: `${KEY}.checkLabel`, params: { startedOn, days: DEFAULT_TREATMENT_DAYS } },
    };
  }
  return {
    dueOn: addCalendarDays(startedOn, days.min),
    windowEndsOn: addCalendarDays(startedOn, days.max),
    product: name,
    reason:
      days.min === days.max
        ? { key: `${KEY}.labelDay`, params: { startedOn, days: days.min } }
        : { key: `${KEY}.labelDays`, params: { startedOn, min: days.min, max: days.max } },
  };
}

export const treatmentFollowUpRule: Rule = {
  id: 'treatment-removal',
  kind: 'treatment',
  evaluate(context) {
    const drafts: RecommendationDraft[] = [];
    for (const { hive, treatments } of context.hives) {
      for (const treatment of treatments) {
        if (treatment.endedOn !== null) continue;
        const schedule = scheduleOf(treatment, context);
        const visibleFrom = addCalendarDays(schedule.dueOn, -LEAD_DAYS);
        if (compareCalendarDates(context.today, visibleFrom) < 0) continue;
        const overdue =
          compareCalendarDates(context.today, schedule.windowEndsOn ?? schedule.dueOn) > 0;
        drafts.push({
          hiveId: hive.id,
          period: treatment.id,
          dueOn: schedule.dueOn,
          windowEndsOn: schedule.windowEndsOn,
          priority: overdue ? 'high' : 'normal',
          title: {
            key: `${KEY}.title`,
            params: { product: schedule.product, startedOn: treatment.startedOn },
          },
          reason: schedule.reason,
        });
      }
    }
    return drafts;
  },
};
