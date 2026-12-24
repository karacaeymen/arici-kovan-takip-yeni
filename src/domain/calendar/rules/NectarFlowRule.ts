import {
  type NectarFlow,
  nectarFlowAppliesTo,
  type NectarResourceType,
} from '../../reference/nectar-flow';
import { isVerified } from '../../reference/reference-fields';
import type { RecommendationDraft } from '../Recommendation';
import type { Rule } from '../Rule';
import { isWithinLead, rangeWindow, shiftMonth, upcomingWindow } from '../season';

// Nektar akımına hazırlık (TODO.md T4.5). Arılığın bölgesindeki önemli bir nektar ya da salgı
// akımı başlamadan önce hazırlık önerir: ballık eklemek, ilaçlamayı akımdan önce bitirmek. Akım
// `reference.nectarFlows`'tan seçilir: arılığın iklim profili akımın profillerinden biri
// (`nectarFlowAppliesTo`; arılığın il alanı olmadığı için yalnızca profil kodu eşleşir), önemi
// `high`, başlangıç ayı biliniyor ve türü `nectar` ya da `honeydew` (polen akımı bal vermez).
// Profil yoksa (seçilmedi ya da içerik inmedi) öneri yoktur; ülke geneli bir akım takvimi yoktur.
// Her akım ayrı bir öneridir ve arılığın tamamı içindir.
//
// Pencere akımın başladığı aydan önceki aydır: ilk günü önerilen gün, son günü akımdan önceki gün.
// Akım ayı `upcomingWindow` ile bulunur, böylece Ocak'ta başlayan akımın hazırlığı önceki yılın
// Aralık'ına düşer. Öneri `LEAD_DAYS` gün önce görünür, akım başlayınca kaybolur.
// Akımın zamanı uzman onaylı değilse (`reviewStatus` `verified` değil) öneri yine yapılır ama
// önceliği `low`'dur ve gerekçe zamanın henüz doğrulanmadığını söyler; doğrulanmışsa `normal`.
// Değişkenler: akımın adı (`flow`), başladığı gün (`startsOn`) ve varsa bal tipi (`honeyType`).
// `period` `<akımın yılı>-<akımın kodu>`'dur (`2027-kestane_karadeniz`).

const PREPARED_RESOURCES: readonly NectarResourceType[] = ['nectar', 'honeydew'];

function reasonKey(flow: NectarFlow): string {
  if (!isVerified(flow)) return 'calendar.rules.nectarFlow.unverified';
  return flow.honeyType === null
    ? 'calendar.rules.nectarFlow.verified'
    : 'calendar.rules.nectarFlow.verifiedHoney';
}

export const nectarFlowRule: Rule = {
  id: 'nectar-flow-prep',
  kind: 'general',
  evaluate(context) {
    const profile = context.reference.climateProfile;
    if (profile === null || context.hives.length === 0) return [];
    const place = { profileCode: profile.code, province: null };

    return context.reference.nectarFlows.flatMap(({ code, data }): RecommendationDraft[] => {
      const startMonth = data.startMonth;
      if (startMonth === null || data.importance !== 'high') return [];
      if (!PREPARED_RESOURCES.includes(data.resourceType)) return [];
      if (!nectarFlowAppliesTo(data, place)) return [];

      const flow = upcomingWindow(context.today, { from: startMonth, to: startMonth });
      const prepMonth = shiftMonth(startMonth, -1);
      const prepYear = startMonth === 1 ? flow.year - 1 : flow.year;
      const window = rangeWindow(prepYear, { from: prepMonth, to: prepMonth });
      if (!isWithinLead(context.today, window)) return [];

      const params = {
        flow: data.name,
        startsOn: flow.dueOn,
        ...(data.honeyType === null ? {} : { honeyType: data.honeyType }),
      };
      return [
        {
          hiveId: null,
          period: `${flow.year}-${code}`,
          dueOn: window.dueOn,
          windowEndsOn: window.windowEndsOn,
          priority: isVerified(data) ? 'normal' : 'low',
          title: { key: 'calendar.rules.nectarFlow.title', params: { flow: data.name } },
          reason: { key: reasonKey(data), params },
        },
      ];
    });
  },
};
