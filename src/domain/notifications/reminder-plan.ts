import { z } from 'zod';

import type { Task } from '../entities/task';
import { calendarDateOf, compareCalendarDates, type CalendarDate } from '../shared/timestamps';

// Görev hatırlatmalarının planı (TODO.md T5.4). Saf hesap: hangi gün, saat kaçta, hangi görevler
// için hatırlatma kurulacağını görevlerden ve kullanıcının bildirim ayarlarından çıkarır. Metin ve
// işletim sistemi çağrısı `LocalNotificationService`'tedir.
//
// Her gün için tek hatırlatma kurulur (o günün bütün görevleri bir arada): telefon bildirimle
// dolmaz ve iOS'un bekleyen yerel bildirim sınırına (64) takılmayız.

/** `SS:DD` biçimindeki saat (24 saat). */
export const timeOfDaySchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Geçersiz saat (SS:DD olmalı)');

/** Sessiz saatler: bu aralıktaki hatırlatma aralığın bitişine kaydırılır. Gece yarısını aşabilir. */
export const quietHoursSchema = z.object({ start: timeOfDaySchema, end: timeOfDaySchema });

export const notificationSettingsSchema = z.object({
  /** Görev hatırlatmaları açık mı (izin ayrıca işletim sisteminden okunur). */
  taskReminders: z.boolean().default(true),
  /** Görev gününde hatırlatmanın saati. */
  reminderTime: timeOfDaySchema.default('08:00'),
  quietHours: quietHoursSchema.nullable().default({ start: '22:00', end: '07:00' }),
});

export type TimeOfDay = z.infer<typeof timeOfDaySchema>;
export type QuietHours = z.infer<typeof quietHoursSchema>;
export type NotificationSettings = z.infer<typeof notificationSettingsSchema>;

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = notificationSettingsSchema.parse(
  {},
);

/** Bugünden itibaren kaç günlük hatırlatma kurulur; sonrası sonraki planlamada eklenir. */
export const REMINDER_HORIZON_DAYS = 30;

/** Gece yarısından beri dakika. */
export function minutesOf(time: TimeOfDay): number {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

const MINUTES_PER_DAY = 24 * 60;

/** Dakikadan saate; gece yarısını iki yönde de aşar (1440 → 00:00, -30 → 23:30). */
export function timeOfDayOf(minute: number): TimeOfDay {
  const wrapped = ((minute % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const twoDigits = (value: number) => String(value).padStart(2, '0');
  return `${twoDigits(Math.floor(wrapped / 60))}:${twoDigits(wrapped % 60)}`;
}

/** Saati verilen dakika kadar ileri (ya da eksiyle geri) alır. */
export const shiftTime = (time: TimeOfDay, minutes: number): TimeOfDay =>
  timeOfDayOf(minutesOf(time) + minutes);

/**
 * Sessiz saatlere düşen hatırlatmayı aynı günde aralığın bitişine taşır. Gece yarısını aşan
 * aralıkta (22:00–07:00) akşam kısmına düşen hatırlatma da o sabahın 07:00'sine alınır: görev
 * gününden sonraya kaymasın. Başı ve sonu aynı olan aralık sessiz saat sayılmaz.
 */
export function applyQuietHours(minute: number, quiet: QuietHours | null): number {
  if (!quiet) return minute;
  const start = minutesOf(quiet.start);
  const end = minutesOf(quiet.end);
  if (start === end) return minute;
  const inside = start < end ? minute >= start && minute < end : minute >= start || minute < end;
  return inside ? end : minute;
}

/** Hatırlatmanın gerçekte geleceği saat (sessiz saate düşüyorsa aralığın bitişi). */
export const effectiveReminderTime = (settings: NotificationSettings): TimeOfDay =>
  timeOfDayOf(applyQuietHours(minutesOf(settings.reminderTime), settings.quietHours));

/** Görevin hatırlatılacağı gün: ertelenmişse erteleme günü, bekliyorsa görev günü; yoksa `null`. */
export function reminderDateOf(task: Pick<Task, 'status' | 'dueOn' | 'snoozedUntil'>) {
  if (task.status === 'pending') return task.dueOn;
  if (task.status === 'snoozed') return task.snoozedUntil;
  return null;
}

export interface ReminderGroup {
  /** Hatırlatmanın günü. */
  date: CalendarDate;
  /** Yerel saatle hatırlatma anı. */
  fireAt: Date;
  /** O günün görevleri: yüksek öncelik önce, sonra başlık sırası. */
  tasks: Task[];
}

const PRIORITY_RANK = { high: 0, normal: 1, low: 2 } as const;

/** Öncelik sırası: yüksek 0, normal ya da belirsiz 1, düşük 2. */
export const priorityRank = (task: Pick<Task, 'priority'>) =>
  task.priority ? PRIORITY_RANK[task.priority] : 1;

function compareTasks(a: Task, b: Task): number {
  return (
    priorityRank(a) - priorityRank(b) ||
    a.title.localeCompare(b.title, 'tr') ||
    a.id.localeCompare(b.id)
  );
}

/** Takvim günü + gece yarısından beri dakika → cihazın yerel saatine göre an. */
function localDateTime(date: CalendarDate, minute: number): Date {
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number);
  return new Date(year, month - 1, day, Math.floor(minute / 60), minute % 60);
}

function addDays(date: CalendarDate, days: number): CalendarDate {
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number);
  return calendarDateOf(new Date(year, month - 1, day + days));
}

/**
 * Kurulacak hatırlatmalar, güne göre sıralı. Hatırlatmalar kapalıysa boş. Geçmiş günler, saati
 * geçmiş bugünkü hatırlatma ve ufkun (`REMINDER_HORIZON_DAYS`) ötesi atlanır; tamamlanan ve
 * kapatılan görev hatırlatılmaz.
 */
export function planTaskReminders(
  tasks: readonly Task[],
  settings: NotificationSettings,
  now: Date,
): ReminderGroup[] {
  if (!settings.taskReminders) return [];
  const minute = applyQuietHours(minutesOf(settings.reminderTime), settings.quietHours);
  const today = calendarDateOf(now);
  const lastDay = addDays(today, REMINDER_HORIZON_DAYS - 1);

  const byDate = new Map<CalendarDate, Task[]>();
  for (const task of tasks) {
    const date = reminderDateOf(task);
    if (!date || compareCalendarDates(date, today) < 0) continue;
    if (compareCalendarDates(date, lastDay) > 0) continue;
    byDate.set(date, [...(byDate.get(date) ?? []), task]);
  }

  return [...byDate.entries()]
    .map(([date, dayTasks]) => ({
      date,
      fireAt: localDateTime(date, minute),
      tasks: [...dayTasks].sort(compareTasks),
    }))
    .filter((group) => group.fireAt.getTime() > now.getTime())
    .sort((a, b) => compareCalendarDates(a.date, b.date));
}
