import type { RecommendationDraft } from '../Recommendation';
import type { Rule } from '../Rule';
import type { RuleContext } from '../RuleContext';
import { isWithinLead, seasonCalendar, upcomingWindow } from '../season';

// Kışlatma hazırlığı (TODO.md T4.5). Kışlatma ayında kovanların kışa hazırlanmasını önerir: giriş
// daraltıcı, fare teli, havalandırma ve yem stoğu. Ay mevsim takviminin `winteringStartMonth`'udur
// (`seasonCalendar`): profilde yazılıysa o, boşsa sonbahar bakımından iki ay sonrası, profil yoksa
// ülke geneli Kasım. Öneri arılığın tamamı içindir.
//
// Pencere o ayın tamamıdır; öneri `LEAD_DAYS` gün önce görünür, ay bitince kaybolur. Kışlatmanın
// kaydı olmadığı için atlama koşulu yoktur; yalnızca arılıkta aktif kovan yoksa öneri yoktur.
// Gerekçe ayın nereden geldiğini söyler: profilde yazılı (`fromProfile`), profilin sonbahar
// ayından türetilmiş (`derived`; bugün bütün profillerde kışlatma ayı boştur) ya da ülke geneli
// (`nationwide`).
// `period` pencerenin yılıdır: aynı ay her yıl bir kez önerilir.

function reasonOf(context: RuleContext): RecommendationDraft['reason'] {
  const profile = context.reference.climateProfile;
  if (profile === null) return { key: 'calendar.rules.wintering.nationwide' };
  const key =
    profile.data.winteringStartMonth === null
      ? 'calendar.rules.wintering.derived'
      : 'calendar.rules.wintering.fromProfile';
  return { key, params: { profile: profile.data.name } };
}

export const winteringRule: Rule = {
  id: 'wintering-prep',
  kind: 'wintering',
  evaluate(context) {
    if (context.hives.length === 0) return [];
    const profile = context.reference.climateProfile;
    const month = seasonCalendar(profile?.data ?? null).winteringStartMonth;
    const window = upcomingWindow(context.today, { from: month, to: month });
    if (!isWithinLead(context.today, window)) return [];
    return [
      {
        hiveId: null,
        period: String(window.year),
        dueOn: window.dueOn,
        windowEndsOn: window.windowEndsOn,
        priority: 'normal',
        title: { key: 'calendar.rules.wintering.title' },
        reason: reasonOf(context),
      },
    ];
  },
};
