import type { Task } from '../../domain/entities/task';
import { createFixedClock } from '../../lib/clock';
import { IDS, SYNC_META } from '../../test-utils/domain-fixtures';
import type { Timer } from '../sync/SyncCoordinator';

import {
  createLocalNotificationService,
  type LocalNotificationDeps,
  type NotificationsAdapter,
  REMINDER_CHANNEL_ID,
  reminderId,
  type ScheduledNotification,
  SETTINGS_KEY,
} from './LocalNotificationService';

jest.mock('../../lib/observability/report', () => ({ reportError: jest.fn() }));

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

/** İşletim sisteminin bekleyen bildirim listesi gibi davranan sahte. */
function fakeNotifications(granted = true) {
  const scheduled = new Map<
    string,
    Parameters<NotificationsAdapter['scheduleNotificationAsync']>[0]
  >();
  const adapter = {
    getPermissionsAsync: jest.fn(async () => ({ granted, canAskAgain: true })),
    requestPermissionsAsync: jest.fn(async () => ({ granted: true, canAskAgain: true })),
    getAllScheduledNotificationsAsync: jest.fn(async (): Promise<ScheduledNotification[]> =>
      [...scheduled.values()].map(({ identifier, content }) => ({ identifier, content })),
    ),
    scheduleNotificationAsync: jest.fn(async (request) => {
      scheduled.set(request.identifier, request);
      return request.identifier;
    }),
    cancelScheduledNotificationAsync: jest.fn(async (identifier: string) => {
      scheduled.delete(identifier);
    }),
  } satisfies NotificationsAdapter;
  return { adapter, scheduled };
}

function fakeTimer() {
  const pending = new Map<number, () => void>();
  let next = 0;
  const timer: Timer = {
    setTimeout: (callback) => {
      pending.set(++next, callback);
      return next;
    },
    clearTimeout: (handle) => pending.delete(handle as number),
  };
  const flush = () => {
    const callbacks = [...pending.values()];
    pending.clear();
    callbacks.forEach((callback) => callback());
  };
  return { timer, pending, flush };
}

const translate = (key: string, params?: Record<string, string | number>) =>
  params && Object.keys(params).length > 0 ? `${key}${JSON.stringify(params)}` : key;

function setup(options: { tasks?: Task[]; granted?: boolean; android?: boolean } = {}) {
  let tasks = options.tasks ?? [task('a')];
  const store = new Map<string, string>();
  const { adapter, scheduled } = fakeNotifications(options.granted ?? true);
  const setNotificationChannelAsync = jest.fn(async () => undefined);
  const notifications = options.android ? { ...adapter, setNotificationChannelAsync } : adapter;
  const listeners = new Set<() => void>();
  const timers = fakeTimer();
  const deps: LocalNotificationDeps = {
    tasks: { listByBusiness: (id) => tasks.filter((t) => t.businessId === id) },
    businesses: { listIds: () => [IDS.business] },
    notifications,
    storage: {
      getItemAsync: async (key) => store.get(key) ?? null,
      setItemAsync: async (key, value) => void store.set(key, value),
      deleteItemAsync: async (key) => void store.delete(key),
    },
    translate,
    // Yerel saatle 1 Mart 2027 10:00.
    clock: createFixedClock(new Date(2027, 2, 1, 10, 0)),
    localChanges: {
      subscribe: (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    },
    timer: timers.timer,
  };
  const service = createLocalNotificationService(deps);
  return {
    service,
    adapter,
    scheduled,
    store,
    timers,
    listeners,
    setNotificationChannelAsync,
    setTasks: (next: Task[]) => {
      tasks = next;
    },
  };
}

describe('LocalNotificationService.reschedule', () => {
  it('görev günü için varsayılan saatte (08:00) tek hatırlatma kurar', async () => {
    const { service, scheduled } = setup({ tasks: [task('a'), task('b', { title: 'Besle' })] });

    await expect(service.reschedule()).resolves.toEqual({
      status: 'scheduled',
      scheduled: 1,
      cancelled: 0,
      kept: 0,
    });

    const request = scheduled.get(reminderId('2027-03-02'))!;
    expect(request.trigger).toEqual({ date: new Date(2027, 2, 2, 8, 0) });
    expect(request.content).toMatchObject({
      title: 'reminders.many{"count":2}',
      body: 'Besle, Görev a',
      data: { kind: 'task-reminder', date: '2027-03-02' },
    });
  });

  it('tek görevde başlık tekil; kural görevinin adı çeviriden; fazlası "ve N iş daha"', async () => {
    const rule = task('r', {
      source: 'rule',
      ruleId: 'spring-check',
      dedupKey: 'k',
      title: 'calendar.rules.springCheck.title',
      message: { title: { key: 'calendar.rules.springCheck.title', params: {} }, reason: null },
    });
    const { service, scheduled } = setup({
      tasks: [rule, ...['b', 'c', 'd', 'e'].map((id) => task(id, { dueOn: '2027-03-03' }))],
    });

    await service.reschedule();

    expect(scheduled.get(reminderId('2027-03-02'))!.content).toMatchObject({
      title: 'reminders.single',
      body: 'calendar.rules.springCheck.title',
    });
    expect(scheduled.get(reminderId('2027-03-03'))!.content.body).toBe(
      'Görev b, Görev c, Görev d reminders.more{"count":1}',
    );
  });

  it('değişmeyen hatırlatmaya dokunmaz, değişeni yeniden kurar, gerekmeyeni siler', async () => {
    const { service, adapter, scheduled, setTasks } = setup({
      tasks: [task('a'), task('b', { dueOn: '2027-03-04' }), task('c', { dueOn: '2027-03-05' })],
    });
    await service.reschedule();
    adapter.scheduleNotificationAsync.mockClear();

    await expect(service.reschedule()).resolves.toMatchObject({ scheduled: 0, kept: 3 });
    expect(adapter.scheduleNotificationAsync).not.toHaveBeenCalled();

    setTasks([
      task('a'),
      task('b', { dueOn: '2027-03-04', title: 'Yeni ad' }),
      task('c', { dueOn: '2027-03-05', status: 'dismissed' }),
    ]);
    await expect(service.reschedule()).resolves.toEqual({
      status: 'scheduled',
      scheduled: 1,
      cancelled: 1,
      kept: 1,
    });
    expect([...scheduled.keys()].sort()).toEqual([
      reminderId('2027-03-02'),
      reminderId('2027-03-04'),
    ]);
    expect(scheduled.get(reminderId('2027-03-04'))!.content.body).toBe('Yeni ad');
  });

  it('başka kaynağın bildirimine dokunmaz', async () => {
    const { service, adapter, scheduled } = setup({ tasks: [] });
    scheduled.set('weather', {
      identifier: 'weather',
      content: { title: 'x', body: 'y', data: { kind: 'weather-alert' } },
      trigger: { date: new Date(2027, 2, 2) },
    });

    await service.reschedule();
    await service.cancelAll();

    expect(adapter.cancelScheduledNotificationAsync).not.toHaveBeenCalled();
    expect(scheduled.has('weather')).toBe(true);
  });

  it('izin yoksa ya da hatırlatmalar kapalıysa kurulu olanları siler', async () => {
    const denied = setup({ granted: false });
    denied.scheduled.set(reminderId('2027-03-02'), {
      identifier: reminderId('2027-03-02'),
      content: { title: 'x', body: 'y', data: { kind: 'task-reminder' } },
      trigger: { date: new Date(2027, 2, 2) },
    });
    await expect(denied.service.reschedule()).resolves.toEqual({
      status: 'no_permission',
      cancelled: 1,
    });

    const { service, scheduled } = setup();
    await service.reschedule();
    await expect(service.updateSettings({ taskReminders: false })).resolves.toMatchObject({
      taskReminders: false,
    });
    expect(scheduled.size).toBe(0);
  });

  it('Android’de kanal bir kez açılır ve hatırlatma o kanala kurulur', async () => {
    const { service, scheduled, setNotificationChannelAsync, setTasks } = setup({ android: true });
    await service.reschedule();
    setTasks([task('a'), task('b', { dueOn: '2027-03-06' })]);
    await service.reschedule();

    expect(setNotificationChannelAsync).toHaveBeenCalledTimes(1);
    expect(setNotificationChannelAsync).toHaveBeenCalledWith(REMINDER_CHANNEL_ID, {
      name: 'reminders.channelName',
    });
    expect(scheduled.get(reminderId('2027-03-06'))!.trigger.channelId).toBe(REMINDER_CHANNEL_ID);
  });

  it('sürerken gelen istek bitince bir kez daha çalışır', async () => {
    const { service, adapter } = setup();
    const first = service.reschedule();
    const second = service.reschedule();
    await Promise.all([first, second]);
    expect(adapter.getPermissionsAsync).toHaveBeenCalledTimes(2);
  });
});

describe('ayarlar', () => {
  it('kayıt yoksa ya da bozuksa varsayılan; değişiklik kaydedilir ve saat yeni ayara uyar', async () => {
    const { service, store, scheduled } = setup();
    await expect(service.getSettings()).resolves.toMatchObject({ reminderTime: '08:00' });
    store.set(SETTINGS_KEY, '{bozuk');
    await expect(service.getSettings()).resolves.toMatchObject({ reminderTime: '08:00' });

    await service.updateSettings({ reminderTime: '06:30', quietHours: null });

    expect(JSON.parse(store.get(SETTINGS_KEY)!)).toEqual({
      taskReminders: true,
      reminderTime: '06:30',
      quietHours: null,
    });
    expect(scheduled.get(reminderId('2027-03-02'))!.trigger.date).toEqual(
      new Date(2027, 2, 2, 6, 30),
    );
  });

  it('sessiz saate düşen saat aralığın bitişine kayar', async () => {
    const { service, scheduled } = setup();
    await service.updateSettings({ reminderTime: '06:30' });
    expect(scheduled.get(reminderId('2027-03-02'))!.trigger.date).toEqual(
      new Date(2027, 2, 2, 7, 0),
    );
  });

  it('geçersiz saat kaydedilmez; sonraki değişikliği durdurmaz', async () => {
    const { service, store } = setup();
    await expect(service.updateSettings({ reminderTime: '25:00' })).rejects.toThrow();
    expect(store.has(SETTINGS_KEY)).toBe(false);
    await expect(service.updateSettings({ reminderTime: '09:00' })).resolves.toMatchObject({
      reminderTime: '09:00',
    });
  });

  it('peş peşe değişiklikler birbirini ezmez; aynı alanda sonuncusu kalır', async () => {
    const { service, store } = setup();
    await Promise.all([
      service.updateSettings({ reminderTime: '09:00' }),
      service.updateSettings({ quietHours: null }),
      service.updateSettings({ reminderTime: '09:30' }),
    ]);
    expect(JSON.parse(store.get(SETTINGS_KEY)!)).toEqual({
      taskReminders: true,
      reminderTime: '09:30',
      quietHours: null,
    });
  });

  it('resetSettings kaydı siler, varsayılana döner; sürmekte olan kaydın arkasından çalışır', async () => {
    const { service, store } = setup();
    const saving = service.updateSettings({ reminderTime: '09:00' });
    await service.resetSettings();
    await saving;
    expect(store.has(SETTINGS_KEY)).toBe(false);
    await expect(service.getSettings()).resolves.toMatchObject({ reminderTime: '08:00' });
  });
});

describe('izin', () => {
  it('getPermission yalnızca okur, requestPermission telefonun penceresini açar', async () => {
    const { service, adapter } = setup({ granted: false });
    await expect(service.getPermission()).resolves.toEqual({ granted: false, canAskAgain: true });
    expect(adapter.requestPermissionsAsync).not.toHaveBeenCalled();
    await expect(service.requestPermission()).resolves.toMatchObject({ granted: true });
  });
});

describe('start / stop', () => {
  it('ilk planlamayı yapar; yerel kayıttan kısa süre sonra yeniden planlar', async () => {
    const { service, adapter, timers, listeners, setTasks } = setup();
    service.start();
    service.start();
    await new Promise(setImmediate);
    expect(adapter.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
    expect(listeners.size).toBe(1);

    setTasks([task('a'), task('b', { dueOn: '2027-03-07' })]);
    listeners.forEach((listener) => listener());
    listeners.forEach((listener) => listener());
    expect(timers.pending.size).toBe(1);
    timers.flush();
    await new Promise(setImmediate);
    expect(adapter.scheduleNotificationAsync).toHaveBeenCalledTimes(2);

    service.stop();
    expect(listeners.size).toBe(0);
  });

  it('kendiliğinden başlayan planlamanın hatası fırlatılmaz, bildirilir', async () => {
    const { reportError } = jest.requireMock('../../lib/observability/report');
    const { service, adapter } = setup();
    adapter.getPermissionsAsync.mockRejectedValueOnce(new Error('izin okunamadı'));
    service.start();
    await new Promise(setImmediate);
    expect(reportError).toHaveBeenCalledWith(
      expect.any(Error),
      expect.objectContaining({ feature: 'notifications', operation: 'reschedule' }),
    );
    service.stop();
  });
});
