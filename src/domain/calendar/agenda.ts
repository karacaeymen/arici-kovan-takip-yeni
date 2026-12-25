import type { Apiary } from '../entities/apiary';
import type { Hive } from '../entities/hive';
import type { Task } from '../entities/task';
import { priorityRank, reminderDateOf } from '../notifications/reminder-plan';
import { calendarDateOf, type CalendarDate, compareCalendarDates } from '../shared/timestamps';
import { addCalendarDays } from '../treatment/withdrawal-period';

import {
  type CalendarViewKind,
  monthWeeksOf,
  weekdayOf,
  weekOf,
  yearMonthsOf,
} from './calendar-grid';
import { laterOf } from './season';

// Görevlerin takvime dağıtılması (TODO.md T4.7). Saf hesap: görevin hangi günde göründüğü,
// gecikip gecikmediği ve gün, hafta, ay, yıl görünümlerinin içeriği.
//
// - Açık görev (bekleyen, ertelenen) hatırlatma gününde görünür (`reminderDateOf`).
// - Tamamlanan görev yapıldığı günde görünür; sayılara girmez.
// - Kapatılan görev takvimde görünmez.

/** Erteleme seçenekleri (gün). */
export const SNOOZE_DAYS = [1, 3, 7] as const;

/** Takvimde gösterilen görev: günü, gecikmesi ve ait olduğu yer. */
export interface AgendaTask extends Task {
  day: CalendarDate;
  /** Günü geçmiş ve hâlâ açık. */
  overdue: boolean;
  apiaryName: string | null;
  hiveNumber: number | null;
}

export interface AgendaRecords {
  tasks: readonly Task[];
  apiaries: readonly Pick<Apiary, 'id' | 'name'>[];
  hives: readonly Pick<Hive, 'id' | 'number'>[];
}

export interface Agenda {
  today: CalendarDate;
  /** Günü geçmiş açık görevler, eskiden yeniye. */
  overdue: AgendaTask[];
  /** Güne göre görevler: önce açıklar; içinde öncelik, sonra aynı işler kovan numarasıyla. */
  byDay: ReadonlyMap<CalendarDate, AgendaTask[]>;
}

export interface AgendaDay {
  date: CalendarDate;
  /** Pazartesi 1 … pazar 7. */
  weekday: number;
  isToday: boolean;
  tasks: AgendaTask[];
  /** Açık görev sayısı. */
  openCount: number;
}

/** Seçili görünümün içeriği. */
export type AgendaPage =
  | { view: 'day'; day: AgendaDay }
  | { view: 'week'; days: AgendaDay[] }
  | { view: 'month'; month: CalendarDate; weeks: (AgendaDay & { inMonth: boolean })[][] }
  | { view: 'year'; months: { month: CalendarDate; isCurrent: boolean; openCount: number }[] };

export const isOpenTask = (task: Pick<Task, 'status' | 'dueOn' | 'snoozedUntil'>) =>
  reminderDateOf(task) !== null;

/** Görevlere takvim günlerini ve yer adlarını ekler. */
export function toAgendaTasks(
  { tasks, apiaries, hives }: AgendaRecords,
  today: CalendarDate,
): AgendaTask[] {
  const names = new Map(apiaries.map((apiary) => [apiary.id, apiary.name]));
  const numbers = new Map(hives.map((hive) => [hive.id, hive.number]));
  return tasks.map((task) => {
    const openOn = reminderDateOf(task);
    const doneOn = task.completedAt === null ? null : calendarDateOf(new Date(task.completedAt));
    return {
      ...task,
      day: openOn ?? doneOn ?? task.dueOn,
      overdue: openOn !== null && compareCalendarDates(openOn, today) < 0,
      apiaryName: (task.apiaryId && names.get(task.apiaryId)) ?? null,
      hiveNumber: (task.hiveId && numbers.get(task.hiveId)) || null,
    };
  });
}

function compareInDay(a: AgendaTask, b: AgendaTask): number {
  return (
    Number(isOpenTask(b)) - Number(isOpenTask(a)) ||
    priorityRank(a) - priorityRank(b) ||
    a.title.localeCompare(b.title, 'tr') ||
    (a.hiveNumber ?? 0) - (b.hiveNumber ?? 0)
  );
}

export function buildAgenda(records: AgendaRecords, today: CalendarDate): Agenda {
  const tasks = toAgendaTasks(records, today)
    .filter((task) => task.status !== 'dismissed')
    .sort(compareInDay);
  const byDay = new Map<CalendarDate, AgendaTask[]>();
  for (const task of tasks) {
    const group = byDay.get(task.day);
    if (group) group.push(task);
    else byDay.set(task.day, [task]);
  }
  const overdue = tasks
    .filter((task) => task.overdue)
    .sort((a, b) => compareCalendarDates(a.day, b.day));
  return { today, overdue, byDay };
}

export function agendaDay({ byDay, today }: Agenda, date: CalendarDate): AgendaDay {
  const tasks = byDay.get(date) ?? [];
  return {
    date,
    weekday: weekdayOf(date),
    isToday: date === today,
    tasks,
    openCount: tasks.filter(isOpenTask).length,
  };
}

/** `date`'i içeren gün, hafta, ay ya da yılın içeriği. */
export function agendaPage(agenda: Agenda, view: CalendarViewKind, date: CalendarDate): AgendaPage {
  const month = date.slice(0, 7);
  switch (view) {
    case 'day':
      return { view, day: agendaDay(agenda, date) };
    case 'week':
      return { view, days: weekOf(date).map((day) => agendaDay(agenda, day)) };
    case 'month':
      return {
        view,
        month: `${month}-01`,
        weeks: monthWeeksOf(date).map((week) =>
          week.map((day) => ({ ...agendaDay(agenda, day), inMonth: day.startsWith(month) })),
        ),
      };
    case 'year': {
      const open = [...agenda.byDay.values()].flat().filter(isOpenTask);
      return {
        view,
        months: yearMonthsOf(date).map((first) => ({
          month: first,
          isCurrent: agenda.today.startsWith(first.slice(0, 7)),
          openCount: open.filter((task) => task.day.startsWith(first.slice(0, 7))).length,
        })),
      };
    }
  }
}

/** Görev `days` gün ertelenirse yeni günü: gösterildiği günden, günü geçmişse bugünden sayılır. */
export function snoozeDateOf(
  task: Pick<Task, 'status' | 'dueOn' | 'snoozedUntil'>,
  days: number,
  today: CalendarDate,
): CalendarDate {
  return addCalendarDays(laterOf(today, reminderDateOf(task) ?? task.dueOn), days);
}
