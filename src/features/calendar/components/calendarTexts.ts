import type { TaskSummary } from '../../../components/ui/TaskListItem/taskText';
import { t, type TranslationKey } from '../../../i18n';

// Takvim görünümlerinin ortak biçimi ve tarih metinleri (TODO.md T4.7). Günler `YYYY-MM-DD`
// metnidir; bileşenler tarih hesabı yapmaz, günleri servis verir.

export type CalendarView = 'day' | 'week' | 'month' | 'year';

export interface CalendarDay {
  date: string;
  /** Pazartesi 1 … pazar 7. */
  weekday: number;
  isToday: boolean;
  tasks: TaskSummary[];
  /** Açık (bekleyen ya da ertelenen) görev sayısı. */
  openCount: number;
}

export interface CalendarMonth {
  /** Ayın ilk günü. */
  month: string;
  isCurrent: boolean;
  openCount: number;
}

export type CalendarPage =
  | { view: 'day'; day: CalendarDay }
  | { view: 'week'; days: CalendarDay[] }
  | { view: 'month'; month: string; weeks: (CalendarDay & { inMonth: boolean })[][] }
  | { view: 'year'; months: CalendarMonth[] };

const year = (date: string) => date.slice(0, 4);

/** "Aralık" */
export const monthName = (date: string) =>
  t(`calendar.months.m${Number(date.slice(5, 7))}` as TranslationKey);

/** "25 Aralık" */
const dayMonth = (date: string) => `${Number(date.slice(8))} ${monthName(date)}`;

/** "25 Aralık Cuma" */
export const dayTitle = ({ date, weekday }: Pick<CalendarDay, 'date' | 'weekday'>) =>
  `${dayMonth(date)} ${t(`calendar.weekdays.d${weekday}` as TranslationKey)}`;

/** "Cum" */
export const weekdayShort = (weekday: number) =>
  t(`calendar.weekdaysShort.d${weekday}` as TranslationKey);

export const openCountText = (count: number) =>
  count > 0 ? t('calendar.openCount', { count }) : t('calendar.noTasks');

/** Ekran okuyucu için gün: "25 Aralık Cuma, Bugün, 2 görev". */
export const dayLabel = (day: CalendarDay) =>
  [dayTitle(day), day.isToday && t('calendar.today'), openCountText(day.openCount)]
    .filter(Boolean)
    .join(', ');

/** Görünümün dönemi: "25 Aralık 2026", "28 Aralık 2026 – 3 Ocak 2027", "Aralık 2026", "2026". */
export function periodTitle(page: CalendarPage): string {
  switch (page.view) {
    case 'day':
      return `${dayMonth(page.day.date)} ${year(page.day.date)}`;
    case 'week': {
      const from = page.days[0]!.date;
      const to = page.days[page.days.length - 1]!.date;
      const start =
        from.slice(0, 7) === to.slice(0, 7)
          ? String(Number(from.slice(8)))
          : year(from) === year(to)
            ? dayMonth(from)
            : `${dayMonth(from)} ${year(from)}`;
      return `${start} – ${dayMonth(to)} ${year(to)}`;
    }
    case 'month':
      return `${monthName(page.month)} ${year(page.month)}`;
    case 'year':
      return year(page.months[0]!.month);
  }
}
