import { calendarDateOf, compareCalendarDates, type Timestamp } from '../../shared/timestamps';
import type { Rule } from '../Rule';
import { isWithinLead, seasonCalendar, upcomingWindow } from '../season';

// İlkbahar ilk kontrolü (TODO.md T4.5). Yılın ilk tam kovan denetimini mevsim takviminin
// `seasonStartMonth` ayında önerir: profilin `firstInspectionMonth`'u; boşsa kritik ilkbaharın
// ertesi ayı, profil yoksa ülke geneli Nisan (`seasonCalendar`). Öneri arılığın tamamı içindir.
//
// Pencere o ayın tamamıdır; öneri `LEAD_DAYS` gün önce görünür, ay bitince kaybolur. Arılıkta
// aktif kovan yoksa ya da her aktif kovan ayın ilk gününde veya sonrasında denetlendiyse öneri
// yoktur. Gerekçe, ayın arılığın iklim profilinden mi (`fromProfile`) ülke geneli takvimden mi
// (`nationwide`) hesaplandığını söyler; profilin adı değişkendir.
// `period` pencerenin yılıdır: aynı ay her yıl bir kez önerilir (Ocak'ta başlayan pencere, Aralık
// sonunda görünse de ertesi yılın dönemidir).

/** Denetimin cihazın yerel saatine göre günü (saklı zamanı okur, saati okumaz). */
const dayOf = (timestamp: Timestamp) => calendarDateOf(new Date(timestamp));

export const springCheckRule: Rule = {
  id: 'spring-check',
  kind: 'inspection',
  evaluate(context) {
    if (context.hives.length === 0) return [];
    const profile = context.reference.climateProfile;
    const month = seasonCalendar(profile?.data ?? null).seasonStartMonth;
    const window = upcomingWindow(context.today, { from: month, to: month });
    if (!isWithinLead(context.today, window)) return [];

    const allInspected = context.hives.every(({ inspections }) => {
      const latest = inspections[0];
      return (
        latest !== undefined && compareCalendarDates(dayOf(latest.inspectedAt), window.dueOn) >= 0
      );
    });
    if (allInspected) return [];

    return [
      {
        hiveId: null,
        period: String(window.year),
        dueOn: window.dueOn,
        windowEndsOn: window.windowEndsOn,
        priority: 'normal',
        title: { key: 'calendar.rules.springCheck.title' },
        reason: profile
          ? {
              key: 'calendar.rules.springCheck.fromProfile',
              params: { profile: profile.data.name },
            }
          : { key: 'calendar.rules.springCheck.nationwide' },
      },
    ];
  },
};
