import { IDS, SYNC_META } from '../../test-utils/domain-fixtures';
import type { Task } from '../entities/task';

import {
  applyQuietHours,
  DEFAULT_NOTIFICATION_SETTINGS,
  effectiveReminderTime,
  minutesOf,
  notificationSettingsSchema,
  planTaskReminders,
  REMINDER_HORIZON_DAYS,
  reminderDateOf,
  shiftTime,
  timeOfDayOf,
} from './reminder-plan';

const task = (id: string, overrides: Partial<Task> = {}): Task => ({
  id,
  businessId: IDS.business,
  ...SYNC_META,
  apiaryId: null,
  hiveId: null,
  source: 'manual',
  ruleId: null,
  dedupKey: null,
  title: `Görev ${id}`,
  dueOn: '2027-03-02',
  status: 'pending',
  completedAt: null,
  snoozedUntil: null,
  notes: null,
  kind: null,
  priority: null,
  windowEndsOn: null,
  message: null,
  ...overrides,
});

// Yerel saatle 1 Mart 2027 10:00 (testler hangi saat diliminde koşarsa koşsun yerel).
const NOW = new Date(2027, 2, 1, 10, 0);
const local = (day: number, hour: number, minute = 0) => new Date(2027, 2, day, hour, minute);

describe('ayarlar', () => {
  it('boş ayar varsayılanlarla dolar', () => {
    expect(DEFAULT_NOTIFICATION_SETTINGS).toEqual({
      taskReminders: true,
      reminderTime: '08:00',
      quietHours: { start: '22:00', end: '07:00' },
    });
  });

  it('geçersiz saat reddedilir', () => {
    expect(notificationSettingsSchema.safeParse({ reminderTime: '24:00' }).success).toBe(false);
    expect(notificationSettingsSchema.safeParse({ reminderTime: '8:00' }).success).toBe(false);
  });

  it('minutesOf', () => {
    expect(minutesOf('00:00')).toBe(0);
    expect(minutesOf('07:30')).toBe(450);
    expect(minutesOf('23:59')).toBe(1439);
  });
});

describe('saat kaydırma', () => {
  it('dakikayı saate çevirir; gece yarısını iki yönde de aşar', () => {
    expect(timeOfDayOf(0)).toBe('00:00');
    expect(timeOfDayOf(450)).toBe('07:30');
    expect(timeOfDayOf(1440)).toBe('00:00');
    expect(timeOfDayOf(-30)).toBe('23:30');
  });

  it('shiftTime ileri ve geri alır', () => {
    expect(shiftTime('08:00', 30)).toBe('08:30');
    expect(shiftTime('23:30', 30)).toBe('00:00');
    expect(shiftTime('00:00', -30)).toBe('23:30');
  });

  it('effectiveReminderTime sessiz saate düşen hatırlatmanın gerçek saatini verir', () => {
    const settings = { ...DEFAULT_NOTIFICATION_SETTINGS, reminderTime: '06:30' };
    expect(effectiveReminderTime(DEFAULT_NOTIFICATION_SETTINGS)).toBe('08:00');
    expect(effectiveReminderTime(settings)).toBe('07:00');
    expect(effectiveReminderTime({ ...settings, quietHours: null })).toBe('06:30');
  });
});

describe('applyQuietHours', () => {
  const overnight = { start: '22:00', end: '07:00' };

  it('sessiz saat yoksa ya da dışındaysa değişmez', () => {
    expect(applyQuietHours(480, null)).toBe(480);
    expect(applyQuietHours(480, overnight)).toBe(480);
    expect(applyQuietHours(applyQuietHours(420, overnight), overnight)).toBe(420);
  });

  it('gece yarısını aşan aralıkta sabah ve akşam kısmı aynı günün bitişine taşınır', () => {
    expect(applyQuietHours(minutesOf('05:00'), overnight)).toBe(420);
    expect(applyQuietHours(minutesOf('23:00'), overnight)).toBe(420);
    expect(applyQuietHours(minutesOf('22:00'), overnight)).toBe(420);
  });

  it('gün içi aralıkta bitişe taşınır; başı ve sonu aynıysa sessiz saat yok', () => {
    const noon = { start: '12:00', end: '14:00' };
    expect(applyQuietHours(minutesOf('13:00'), noon)).toBe(840);
    expect(applyQuietHours(minutesOf('14:00'), noon)).toBe(840);
    expect(applyQuietHours(minutesOf('11:59'), noon)).toBe(719);
    expect(applyQuietHours(minutesOf('13:00'), { start: '13:00', end: '13:00' })).toBe(780);
  });
});

describe('reminderDateOf', () => {
  it('bekleyen görev günü, ertelenen erteleme günü; biten ve kapatılan yok', () => {
    expect(reminderDateOf(task('a'))).toBe('2027-03-02');
    expect(reminderDateOf(task('a', { status: 'snoozed', snoozedUntil: '2027-03-05' }))).toBe(
      '2027-03-05',
    );
    expect(reminderDateOf(task('a', { status: 'done' }))).toBeNull();
    expect(reminderDateOf(task('a', { status: 'dismissed' }))).toBeNull();
  });
});

describe('planTaskReminders', () => {
  const settings = { ...DEFAULT_NOTIFICATION_SETTINGS, reminderTime: '09:30' };

  it('aynı günün görevleri tek hatırlatmada, öncelik sonra başlık sırasıyla', () => {
    const plan = planTaskReminders(
      [
        task('b', { title: 'Çerçeve ekle' }),
        task('c', { title: 'Besle', priority: 'high' }),
        task('d', { title: 'Arı topla', dueOn: '2027-03-04' }),
        task('a', { title: 'Ana arı bak' }),
      ],
      settings,
      NOW,
    );
    expect(plan.map((group) => group.date)).toEqual(['2027-03-02', '2027-03-04']);
    expect(plan[0]?.fireAt).toEqual(local(2, 9, 30));
    expect(plan[0]?.tasks.map((t) => t.id)).toEqual(['c', 'a', 'b']);
    expect(plan[1]?.tasks.map((t) => t.id)).toEqual(['d']);
  });

  it('ertelenen görev erteleme gününde; biten, kapatılan ve geçmiş görev yok', () => {
    const plan = planTaskReminders(
      [
        task('a', { status: 'snoozed', snoozedUntil: '2027-03-06' }),
        task('b', { status: 'done', completedAt: '2027-03-01T08:00:00.000Z' }),
        task('c', { status: 'dismissed' }),
        task('d', { dueOn: '2027-02-27' }),
      ],
      settings,
      NOW,
    );
    expect(plan.map((group) => [group.date, group.tasks.map((t) => t.id)])).toEqual([
      ['2027-03-06', ['a']],
    ]);
  });

  it('bugünkü hatırlatma saati geçtiyse kurulmaz, geçmediyse kurulur', () => {
    const today = [task('a', { dueOn: '2027-03-01' })];
    expect(planTaskReminders(today, settings, NOW)).toEqual([]);
    expect(planTaskReminders(today, settings, local(1, 6))[0]?.fireAt).toEqual(local(1, 9, 30));
  });

  it('sessiz saate düşen saat aralığın bitişine kayar', () => {
    const plan = planTaskReminders(
      [task('a')],
      { ...settings, reminderTime: '06:00', quietHours: { start: '21:00', end: '07:15' } },
      NOW,
    );
    expect(plan[0]?.fireAt).toEqual(local(2, 7, 15));
  });

  it('ufkun ötesindeki görev şimdilik kurulmaz', () => {
    const lastDay = new Date(2027, 2, REMINDER_HORIZON_DAYS);
    const pad = (n: number) => String(n).padStart(2, '0');
    const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const after = new Date(2027, 2, REMINDER_HORIZON_DAYS + 1);
    const plan = planTaskReminders(
      [task('a', { dueOn: iso(lastDay) }), task('b', { dueOn: iso(after) })],
      settings,
      NOW,
    );
    expect(plan.map((group) => group.tasks[0]?.id)).toEqual(['a']);
  });

  it('hatırlatmalar kapalıysa plan boş', () => {
    expect(planTaskReminders([task('a')], { ...settings, taskReminders: false }, NOW)).toEqual([]);
  });
});
