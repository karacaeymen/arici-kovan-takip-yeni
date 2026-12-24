import { STALE_INSPECTION_DAYS } from '../../apiary/apiary-alerts';
import type { Inspection } from '../../entities/inspection';
import { type CalendarDate, calendarDateOf, type Timestamp } from '../../shared/timestamps';
import { addCalendarDays } from '../../treatment/withdrawal-period';
import type { RecommendationDraft } from '../Recommendation';
import type { Rule } from '../Rule';
import {
  daysBetween,
  type DateWindow,
  isWithinLead,
  type SeasonCalendar,
  seasonCalendar,
  shiftMonth,
  upcomingWindow,
} from '../season';

// Oğul önleme (TODO.md T4.5). Oğul mevsiminde, son denetimde güçlü görünen her kovan için oğul
// önlemini (yer açma, ana arı hücrelerine bakma) önerir.
//
// Oğul mevsimi ilk ana akımın (`seasonCalendar(...).mainFlowMonths[0]`) başlamasından önceki 6
// haftadır: öneri akımın ilk gününden 42 gün önce, pencere akımdan önceki gün biter. Akımın yılı
// `upcomingWindow`'dan gelir; akım başlayınca pencere geçmişte kalır, akım bitince ertesi yılın
// mevsimine geçilir. Ana akım bilinmiyorsa (profil yoksa da) sezon başı ayının
// (`seasonStartMonth`) ertesi ayı kullanılır ve gerekçe dönemin yaklaşık olduğunu söyler.
//
// Öneri yalnızca pencerenin içinde görünür (önceden görünme yok: `isWithinLead(..., 0)`).
// Kovanın en yeni denetimi son 21 günde (`STALE_INSPECTION_DAYS`) yapılmış ve koloni güçlü
// olmalıdır: en az 8 çerçeve arı ya da en az 6 çerçeve yavru. 10 ve üzeri çerçeve arıda öncelik
// yüksektir. Gerekçe son denetimdeki çerçeve sayılarını verir (girilmemiş sayı yazılmaz).
// `period` akımın (yedekte sezon başının ertesi ayının) yılıdır: her yıl bir kez önerilir.

export const STRONG_BEE_FRAMES = 8;
export const STRONG_BROOD_FRAMES = 6;
/** Bu kadar çerçeve arıda oğul riski yüksek sayılır. */
export const VERY_STRONG_BEE_FRAMES = 10;
/** Oğul mevsimi: ilk ana akımdan önceki gün sayısı (6 hafta). */
export const SWARM_SEASON_DAYS = 42;

const KEY = 'calendar.rules.swarmPrevention';

interface SwarmWindow extends DateWindow {
  year: number;
  /** Ana akım bilinmediği için sezon başına göre tahmin edilen pencere. */
  approximate: boolean;
}

/** Denetimin cihazın yerel saatine göre günü (saklı zamanı okur, saati okumaz). */
const dayOf = (timestamp: Timestamp) => calendarDateOf(new Date(timestamp));

function swarmWindow(calendar: SeasonCalendar, today: CalendarDate): SwarmWindow {
  const firstFlow = calendar.mainFlowMonths[0];
  if (firstFlow) {
    const flow = upcomingWindow(today, firstFlow);
    return {
      dueOn: addCalendarDays(flow.dueOn, -SWARM_SEASON_DAYS),
      windowEndsOn: addCalendarDays(flow.dueOn, -1),
      year: flow.year,
      approximate: false,
    };
  }
  const month = shiftMonth(calendar.seasonStartMonth, 1);
  return { ...upcomingWindow(today, { from: month, to: month }), approximate: true };
}

function reasonOf(
  { beeFrames, broodFrames }: Inspection,
  approximate: boolean,
): NonNullable<RecommendationDraft['reason']> {
  const params = {
    ...(beeFrames !== null && { beeFrames }),
    ...(broodFrames !== null && { broodFrames }),
  };
  if (approximate) return { key: `${KEY}.approximate`, params };
  if (beeFrames !== null && broodFrames !== null) return { key: `${KEY}.strongColony`, params };
  return { key: beeFrames !== null ? `${KEY}.strongBees` : `${KEY}.strongBrood`, params };
}

const isStrong = ({ beeFrames, broodFrames }: Inspection) =>
  (beeFrames ?? 0) >= STRONG_BEE_FRAMES || (broodFrames ?? 0) >= STRONG_BROOD_FRAMES;

export const swarmPreventionRule: Rule = {
  id: 'swarm-prevention',
  kind: 'swarm',
  evaluate(context) {
    const calendar = seasonCalendar(context.reference.climateProfile?.data ?? null);
    const window = swarmWindow(calendar, context.today);
    if (!isWithinLead(context.today, window, 0)) return [];

    const drafts: RecommendationDraft[] = [];
    for (const { hive, inspections } of context.hives) {
      const latest = inspections[0];
      if (!latest || !isStrong(latest)) continue;
      if (daysBetween(dayOf(latest.inspectedAt), context.today) >= STALE_INSPECTION_DAYS) continue;
      drafts.push({
        hiveId: hive.id,
        period: String(window.year),
        dueOn: window.dueOn,
        windowEndsOn: window.windowEndsOn,
        priority: (latest.beeFrames ?? 0) >= VERY_STRONG_BEE_FRAMES ? 'high' : 'normal',
        title: { key: `${KEY}.title`, params: { hive: hive.number } },
        reason: reasonOf(latest, window.approximate),
      });
    }
    return drafts;
  },
};
