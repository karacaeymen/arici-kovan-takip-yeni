import type { ClimateProfile } from '../reference/climate-profile';
import { type Month, type MonthRange, monthsBetween } from '../reference/reference-fields';
import { type CalendarDate, compareCalendarDates } from '../shared/timestamps';
import { addCalendarDays } from '../treatment/withdrawal-period';

// Takvim kurallarının ortak mevsim ve tarih hesabı (TODO.md T4.5). Saf fonksiyonlar.
//
// `seasonCalendar` arılığın iklim profilinden (T4.2) kuralların okuduğu ayları çıkarır. Profil
// seçilmediyse ya da bir ay profilde boşsa ülke geneli değer ya da profilin başka bir ayından
// türetilen değer kullanılır; hangisinin kullanıldığı `fromProfile` ile bilinir. Ülke geneli
// değerler `docs/icerik/README.md`'deki kaynaklardandır: kritik ilkbahar Ocak–Mart (Uğurlutepe),
// sonbahar bakımı Eylül (HAYGEM). Ana akım bilinmiyorsa boş kalır; ona bağlı kurallar öneri
// üretmez.
//
// Öneri, günü gelmeden `LEAD_DAYS` gün önce görünür (`isWithinLead`) ve penceresi bitince
// kaybolur. Pencereler takvim ayına bağlıdır; aynı ay her yıl aynı pencereyi verir, böylece
// `period` olarak yıl kullanılabilir.

/** Önerinin, günü gelmeden kaç gün önce görüneceği. */
export const LEAD_DAYS = 14;

/** Ülke geneli kritik ilkbahar dönemi (Uğurlutepe: Ocak–Mart). */
export const NATIONWIDE_CRITICAL_SPRING: readonly MonthRange[] = Object.freeze([
  { from: 1, to: 3 },
]);
/** Ülke geneli sonbahar bakımı başlangıcı (HAYGEM: Eylül). */
export const NATIONWIDE_AUTUMN_CARE_MONTH: Month = 9;
/** Kışlatma ayı profilde yoksa sonbahar bakımından kaç ay sonra başladığı varsayılır. */
export const WINTERING_AFTER_AUTUMN_CARE_MONTHS = 2;

export interface SeasonCalendar {
  /** Kovanın açılmadığı, kek verilen dönem. */
  criticalSpringMonths: readonly MonthRange[];
  /** İlk kovan kontrolünün ayı: profilde yoksa kritik ilkbaharın ertesi ayı. */
  seasonStartMonth: Month;
  /** Esas nektar/salgı akımı; bilinmiyorsa boş (ilaç ve şurup verilmeyen dönem). */
  mainFlowMonths: readonly MonthRange[];
  /** Sonbahar bakımı: profilde yoksa son ana akımın ertesi ayı, o da yoksa Eylül. */
  autumnCareStartMonth: Month;
  /** Kışlatma: profilde yoksa sonbahar bakımından iki ay sonra. */
  winteringStartMonth: Month;
  /** Kovanın açılıp denetlendiği aylar: ilk kontrolden kışlatmadan önceki aya kadar. */
  activeMonths: readonly Month[];
  /** Arılığın profili var mı; yoksa bütün aylar ülke geneli ya da türetilmiş değerdir. */
  fromProfile: boolean;
}

/** Ayın `offset` ay sonrası (`12` + 1 → `1`). */
export function shiftMonth(month: Month, offset: number): Month {
  return ((((month - 1 + offset) % 12) + 12) % 12) + 1;
}

/** Profilden takvim ayları; profil `null` ise ülke geneli değerler. */
export function seasonCalendar(profile: ClimateProfile | null): SeasonCalendar {
  const criticalSpringMonths =
    profile && profile.criticalSpringMonths.length > 0
      ? profile.criticalSpringMonths
      : NATIONWIDE_CRITICAL_SPRING;
  const lastSpring = criticalSpringMonths[criticalSpringMonths.length - 1]!;
  const seasonStartMonth = profile?.firstInspectionMonth ?? shiftMonth(lastSpring.to, 1);
  const mainFlowMonths = profile?.mainFlowMonths ?? [];
  const lastFlow = mainFlowMonths[mainFlowMonths.length - 1];
  const autumnCareStartMonth =
    profile?.autumnCareStartMonth ??
    (lastFlow ? shiftMonth(lastFlow.to, 1) : NATIONWIDE_AUTUMN_CARE_MONTH);
  const winteringStartMonth =
    profile?.winteringStartMonth ??
    shiftMonth(autumnCareStartMonth, WINTERING_AFTER_AUTUMN_CARE_MONTHS);
  return {
    criticalSpringMonths,
    seasonStartMonth,
    mainFlowMonths,
    autumnCareStartMonth,
    winteringStartMonth,
    activeMonths: monthsBetween(seasonStartMonth, shiftMonth(winteringStartMonth, -1)),
    fromProfile: profile !== null,
  };
}

const pad = (value: number) => String(value).padStart(2, '0');

/** Ayın ilk günü. */
export function monthStart(year: number, month: Month): CalendarDate {
  return `${String(year).padStart(4, '0')}-${pad(month)}-01`;
}

/** Ayın son günü. */
export function monthEnd(year: number, month: Month): CalendarDate {
  return addCalendarDays(monthStart(month === 12 ? year + 1 : year, shiftMonth(month, 1)), -1);
}

/** `from`'dan `to`'ya kaç gün var (`to` önceyse eksi). */
export function daysBetween(from: CalendarDate, to: CalendarDate): number {
  const utc = (date: CalendarDate) => {
    const [y, m, d] = date.split('-').map(Number) as [number, number, number];
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((utc(to) - utc(from)) / 86_400_000);
}

/** Önerinin günü ve son günü (ikisi de dahil). */
export interface DateWindow {
  dueOn: CalendarDate;
  windowEndsOn: CalendarDate;
}

/** Bir aralığın `year` yılında başlayan penceresi; yıl sonunu aşan aralık ertesi yıl biter. */
export function rangeWindow(year: number, range: MonthRange): DateWindow {
  return {
    dueOn: monthStart(year, range.from),
    windowEndsOn: monthEnd(range.to < range.from ? year + 1 : year, range.to),
  };
}

/**
 * Bugüne göre bir aralığın sıradaki penceresi ve başladığı yıl: bu yılki pencere bitmediyse o,
 * bittiyse ertesi yılınki. Yıl sonunu aşan aralıkta geçen yıl başlayan pencere hâlâ sürüyorsa o
 * döner (Kasım–Şubat aralığında Ocak'ta geçen Kasım'ın penceresi).
 */
export function upcomingWindow(
  today: CalendarDate,
  range: MonthRange,
): DateWindow & { year: number } {
  const year = Number(today.slice(0, 4));
  for (const candidate of [year - 1, year, year + 1]) {
    const window = rangeWindow(candidate, range);
    if (compareCalendarDates(today, window.windowEndsOn) <= 0)
      return { ...window, year: candidate };
  }
  /* istanbul ignore next -- ertesi yılın penceresi her zaman bugünden sonra biter */
  throw new Error('unreachable');
}

/** Bugün, pencerenin `leadDays` gün öncesinden son gününe kadar (dahil) mi. */
export function isWithinLead(
  today: CalendarDate,
  window: DateWindow,
  leadDays: number = LEAD_DAYS,
): boolean {
  return (
    compareCalendarDates(today, addCalendarDays(window.dueOn, -leadDays)) >= 0 &&
    compareCalendarDates(today, window.windowEndsOn) <= 0
  );
}

/** İki takvim gününden sonraki. */
export function laterOf(a: CalendarDate, b: CalendarDate): CalendarDate {
  return compareCalendarDates(a, b) >= 0 ? a : b;
}
