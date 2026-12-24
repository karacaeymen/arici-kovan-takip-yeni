import { type CalendarDate, compareCalendarDates } from '../../shared/timestamps';
import type { RecommendationDraft } from '../Recommendation';
import type { Rule } from '../Rule';
import type { RuleContext } from '../RuleContext';
import { isWithinLead, seasonCalendar, upcomingWindow } from '../season';

// Kritik ilkbahar yem kontrolü (TODO.md T4.5). Kovanın açılmadığı kritik ilkbahar döneminde kek
// stoğunun dışarıdan (kapak aralanmadan, üstten) kontrol edilip azaldıysa eklenmesini önerir.
// Dönem mevsim takviminin `criticalSpringMonths` aralıklarıdır: profildeki aralıklar, profil
// yoksa ya da liste boşsa ülke geneli Ocak–Mart (`seasonCalendar`). Öneri arılığın tamamı içindir.
//
// Her aralık ayrı bir öneridir; pencere aralığın tamamıdır (`upcomingWindow`, yıl sonunu aşan
// aralık ertesi yıl biter), öneri `LEAD_DAYS` gün önce görünür. Arılıkta aktif kovan yoksa ya da
// her aktif kovana pencerenin ilk gününde veya sonrasında besleme yapıldıysa öneri yoktur.
// Gerekçe, dönemin iklim profilinden mi (`fromProfile`) ülke geneli takvimden mi (`nationwide`)
// geldiğini söyler.
// `period` `<pencerenin yılı>-<aralığın ilk ayı>`'dır (`2027-1`): aynı aralık her yıl bir kez,
// aynı yıldaki iki aralık ayrı önerilir.

/** Her aktif kovana `since` gününde ya da sonrasında besleme yapıldı mı (beslemeler en yeni önce). */
const everyHiveFedSince = (context: RuleContext, since: CalendarDate) =>
  context.hives.every(({ feedings }) => {
    const latest = feedings[0];
    return latest !== undefined && compareCalendarDates(latest.fedOn, since) >= 0;
  });

export const springFeedingRule: Rule = {
  id: 'spring-feeding-check',
  kind: 'feeding',
  evaluate(context) {
    if (context.hives.length === 0) return [];
    const profile = context.reference.climateProfile;
    const { criticalSpringMonths } = seasonCalendar(profile?.data ?? null);
    const reason = profile
      ? { key: 'calendar.rules.springFeeding.fromProfile', params: { profile: profile.data.name } }
      : { key: 'calendar.rules.springFeeding.nationwide' };

    return criticalSpringMonths.flatMap((range): RecommendationDraft[] => {
      const window = upcomingWindow(context.today, range);
      if (!isWithinLead(context.today, window) || everyHiveFedSince(context, window.dueOn)) {
        return [];
      }
      return [
        {
          hiveId: null,
          period: `${window.year}-${range.from}`,
          dueOn: window.dueOn,
          windowEndsOn: window.windowEndsOn,
          priority: 'normal',
          title: { key: 'calendar.rules.springFeeding.title' },
          reason,
        },
      ];
    });
  },
};
