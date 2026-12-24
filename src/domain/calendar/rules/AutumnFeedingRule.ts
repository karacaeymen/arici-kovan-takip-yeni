import { isMonthInRanges, type MonthRange } from '../../reference/reference-fields';
import { compareCalendarDates } from '../../shared/timestamps';
import type { Rule } from '../Rule';
import {
  isWithinLead,
  seasonCalendar,
  shiftMonth,
  type SeasonCalendar,
  upcomingWindow,
} from '../season';

// Sonbahar beslemesi (TODO.md T4.5). Sonbahar bakımında kışlık yem stoğunun kontrol edilip
// eksikse tamamlanmasını önerir. Pencere mevsim takviminin `autumnCareStartMonth` ayından
// `winteringStartMonth`'tan önceki aya kadardır (`seasonCalendar`: profildeki aylar; boşsa son ana
// akımın ertesi ayı ya da ülke geneli Eylül, kışlatma bundan iki ay sonra). Kışlatma ertesi aysa
// (ya da veri hatasıyla aynı aysa) pencere yalnızca sonbahar ayıdır. Öneri arılığın tamamı içindir.
//
// Öneri `LEAD_DAYS` gün önce görünür, pencere bitince kaybolur. Bugün bir ana akım ayındaysa
// öneri yoktur: akımda şurup verilmez (`mainFlowMonths`; Ege'de akım Kasım'da bitip bakım Aralık'ta
// başlarsa öneri Aralık'ın ilk günü görünür). Arılıkta aktif kovan yoksa ya da her aktif kovana
// pencerenin ilk gününde veya sonrasında besleme yapıldıysa öneri yoktur. Gerekçe, ayların iklim
// profilinden mi (`fromProfile`) ülke geneli takvimden mi (`nationwide`) geldiğini söyler.
// `period` pencerenin başladığı yıldır (Aralık–Ocak penceresi Aralık'ın yılıdır).

/** Sonbahar bakımından kışlatmadan önceki aya kadar. */
function autumnRange({ autumnCareStartMonth, winteringStartMonth }: SeasonCalendar): MonthRange {
  const to =
    winteringStartMonth === autumnCareStartMonth
      ? autumnCareStartMonth
      : shiftMonth(winteringStartMonth, -1);
  return { from: autumnCareStartMonth, to };
}

export const autumnFeedingRule: Rule = {
  id: 'autumn-feeding',
  kind: 'feeding',
  evaluate(context) {
    if (context.hives.length === 0) return [];
    const profile = context.reference.climateProfile;
    const calendar = seasonCalendar(profile?.data ?? null);
    if (isMonthInRanges(context.month, calendar.mainFlowMonths)) return [];
    const window = upcomingWindow(context.today, autumnRange(calendar));
    if (!isWithinLead(context.today, window)) return [];

    const allFed = context.hives.every(({ feedings }) => {
      const latest = feedings[0];
      return latest !== undefined && compareCalendarDates(latest.fedOn, window.dueOn) >= 0;
    });
    if (allFed) return [];

    return [
      {
        hiveId: null,
        period: String(window.year),
        dueOn: window.dueOn,
        windowEndsOn: window.windowEndsOn,
        priority: 'normal',
        title: { key: 'calendar.rules.autumnFeeding.title' },
        reason: profile
          ? {
              key: 'calendar.rules.autumnFeeding.fromProfile',
              params: { profile: profile.data.name },
            }
          : { key: 'calendar.rules.autumnFeeding.nationwide' },
      },
    ];
  },
};
