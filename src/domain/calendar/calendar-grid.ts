import type { CalendarDate } from '../shared/timestamps';
import { addCalendarDays } from '../treatment/withdrawal-period';

import { monthEnd, monthStart } from './season';

// Takvim görünümlerinin günleri (TODO.md T4.7). Saf hesap: hafta pazartesi başlar; günler
// `YYYY-MM-DD` metnidir ve UTC ile hesaplanır, cihazın saat dilimi sonucu değiştirmez.

export type CalendarViewKind = 'day' | 'week' | 'month' | 'year';

const yearOf = (date: CalendarDate) => Number(date.slice(0, 4));
const monthOf = (date: CalendarDate) => Number(date.slice(5, 7));

/** Haftanın günü: pazartesi 1 … pazar 7. */
export function weekdayOf(date: CalendarDate): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay() || 7;
}

/** Günün haftası: pazartesiden pazara 7 gün. */
export function weekOf(date: CalendarDate): CalendarDate[] {
  const monday = addCalendarDays(date, 1 - weekdayOf(date));
  return Array.from({ length: 7 }, (_, index) => addCalendarDays(monday, index));
}

/** Günün ayını örten tam haftalar; baştaki ve sondaki komşu ay günleri dahil. */
export function monthWeeksOf(date: CalendarDate): CalendarDate[][] {
  const last = monthEnd(yearOf(date), monthOf(date));
  const weeks: CalendarDate[][] = [];
  for (
    let day = monthStart(yearOf(date), monthOf(date));
    weekOf(day)[0]! <= last;
    day = addCalendarDays(day, 7)
  ) {
    weeks.push(weekOf(day));
  }
  return weeks;
}

/** Günün yılındaki 12 ayın ilk günleri. */
export function yearMonthsOf(date: CalendarDate): CalendarDate[] {
  return Array.from({ length: 12 }, (_, index) => monthStart(yearOf(date), index + 1));
}

/** Görünümde `step` dönem ileri (eksi: geri). Ay ve yılda gün yoksa ayın son günü (31 Oca → 28 Şub). */
export function shiftDate(view: CalendarViewKind, date: CalendarDate, step: number): CalendarDate {
  if (view === 'day') return addCalendarDays(date, step);
  if (view === 'week') return addCalendarDays(date, step * 7);
  const months = yearOf(date) * 12 + monthOf(date) - 1 + step * (view === 'year' ? 12 : 1);
  const year = Math.floor(months / 12);
  const month = (months % 12) + 1;
  const last = monthEnd(year, month);
  const target = `${last.slice(0, 8)}${date.slice(8)}`;
  return target < last ? target : last;
}

/** `other`, `date`'in gösterildiği dönemin içinde mi (ayda ve yılda komşu günler sayılmaz). */
export function isInPeriod(view: CalendarViewKind, date: CalendarDate, other: CalendarDate) {
  if (view === 'week') return weekOf(date).includes(other);
  const prefix = { day: 10, month: 7, year: 4 }[view];
  return date.slice(0, prefix) === other.slice(0, prefix);
}
