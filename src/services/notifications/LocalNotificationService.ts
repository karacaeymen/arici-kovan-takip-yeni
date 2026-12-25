import type { Task } from '../../domain/entities/task';
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  type NotificationSettings,
  notificationSettingsSchema,
  planTaskReminders,
  type ReminderGroup,
} from '../../domain/notifications/reminder-plan';
import type { Clock } from '../../lib/clock';
import { reportError } from '../../lib/observability/report';
import { withServiceErrors } from '../../lib/observability/withServiceErrors';
import type { Timer } from '../sync/SyncCoordinator';

// Görev hatırlatmaları (TODO.md T5.4): yerel görevlerden günlük hatırlatmaları kurar, görev ya da
// ayar değişince günceller, gerekmeyenleri iptal eder. Hangi gün ve saatte kurulacağı saf
// `planTaskReminders`'tadır; burası metni çevirir ve işletim sistemindeki listeyi plana uydurur
// (aynı kalan dokunulmaz, değişen yeniden kurulur, fazlası silinir). Ekran bilmez: ayar ekranı
// (T5.4 arayüz kısmı) `getSettings`/`updateSettings`'i, arka plan işi (T5.7) `reschedule`'u çağırır.

export const REMINDER_KIND = 'task-reminder';
export const REMINDER_CHANNEL_ID = 'task-reminders';
export const SETTINGS_KEY = 'notifications.settings';
/** Bildirim gövdesinde adı yazılan en fazla görev; kalanı "ve N görev daha". */
export const MAX_TITLES_IN_BODY = 3;
/** Yerel kayıttan sonra yeniden planlamaya kadar beklenen süre (peş peşe kayıtlar tek seferde). */
export const LOCAL_CHANGE_DELAY_MS = 2_000;

export interface ScheduledNotification {
  identifier: string;
  content: { data?: Record<string, unknown> | null };
}

export interface NotificationPermission {
  granted: boolean;
  /** `false` ise telefon izin penceresi göstermez; izin yalnızca ayarlardan verilir. */
  canAskAgain: boolean;
}

/** `expo-notifications`'ın kullanılan kısmı (gerçeği `index.ts`'te bağlanır). */
export interface NotificationsAdapter {
  getPermissionsAsync(): Promise<NotificationPermission>;
  requestPermissionsAsync(): Promise<NotificationPermission>;
  getAllScheduledNotificationsAsync(): Promise<ScheduledNotification[]>;
  scheduleNotificationAsync(request: {
    identifier: string;
    content: { title: string; body: string; data: Record<string, unknown> };
    trigger: { date: Date; channelId?: string };
  }): Promise<string>;
  cancelScheduledNotificationAsync(identifier: string): Promise<void>;
  /** Yalnızca Android: bildirim kanalı. iOS'ta verilmez. */
  setNotificationChannelAsync?(id: string, channel: { name: string }): Promise<unknown>;
}

export interface LocalNotificationDeps {
  tasks: { listByBusiness(businessId: string): Task[] };
  businesses: { listIds(): string[] };
  notifications: NotificationsAdapter;
  /** Ayarların cihazda tutulduğu yer (`expo-secure-store`). */
  storage: {
    getItemAsync(key: string): Promise<string | null>;
    setItemAsync(key: string, value: string): Promise<void>;
    deleteItemAsync(key: string): Promise<void>;
  };
  translate: (key: string, params?: Record<string, string | number>) => string;
  clock: Clock;
  /** Yerel kayıt bildirimi (`OutboxRepository.onLocalChange`); görev değişince yeniden planlanır. */
  localChanges?: { subscribe(listener: () => void): () => void };
  timer?: Timer;
  localChangeDelayMs?: number;
}

export type RescheduleResult =
  | { status: 'scheduled'; scheduled: number; cancelled: number; kept: number }
  | { status: 'disabled' | 'no_permission'; cancelled: number };

const systemTimer: Timer = {
  setTimeout: (callback, ms) => setTimeout(callback, ms),
  clearTimeout: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

export const reminderId = (date: string) => `${REMINDER_KIND}:${date}`;

export function createLocalNotificationService(deps: LocalNotificationDeps) {
  const timer = deps.timer ?? systemTimer;
  const delay = deps.localChangeDelayMs ?? LOCAL_CHANGE_DELAY_MS;
  let channelReady: Promise<unknown> | null = null;
  let running: Promise<RescheduleResult> | null = null;
  let rerun = false;
  let pending: unknown = null;
  let unsubscribe: (() => void) | null = null;
  /** Ayar kayıtları sırayla yapılır; peş peşe iki değişiklik birbirini ezmesin. */
  let saving: Promise<unknown> = Promise.resolve();

  async function getSettings(): Promise<NotificationSettings> {
    const raw = await deps.storage.getItemAsync(SETTINGS_KEY);
    if (!raw) return DEFAULT_NOTIFICATION_SETTINGS;
    try {
      const parsed = notificationSettingsSchema.safeParse(JSON.parse(raw));
      return parsed.success ? parsed.data : DEFAULT_NOTIFICATION_SETTINGS;
    } catch {
      return DEFAULT_NOTIFICATION_SETTINGS;
    }
  }

  const taskTitle = (task: Task) =>
    task.message ? deps.translate(task.message.title.key, task.message.title.params) : task.title;

  function contentOf(group: ReminderGroup) {
    const count = group.tasks.length;
    const names = group.tasks.slice(0, MAX_TITLES_IN_BODY).map(taskTitle).join(', ');
    const rest = count - MAX_TITLES_IN_BODY;
    const body = rest > 0 ? `${names} ${deps.translate('reminders.more', { count: rest })}` : names;
    const title =
      count === 1
        ? deps.translate('reminders.single')
        : deps.translate('reminders.many', { count });
    const fingerprint = `${group.fireAt.getTime()}|${title}|${body}`;
    return { title, body, data: { kind: REMINDER_KIND, date: group.date, fingerprint } };
  }

  async function ours(): Promise<ScheduledNotification[]> {
    const all = await deps.notifications.getAllScheduledNotificationsAsync();
    return all.filter((item) => item.content.data?.kind === REMINDER_KIND);
  }

  async function cancelAll(): Promise<number> {
    const scheduled = await ours();
    for (const item of scheduled) {
      await deps.notifications.cancelScheduledNotificationAsync(item.identifier);
    }
    return scheduled.length;
  }

  function ensureChannel() {
    const { setNotificationChannelAsync } = deps.notifications;
    if (!setNotificationChannelAsync) return Promise.resolve();
    channelReady ??= setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
      name: deps.translate('reminders.channelName'),
    }).catch((error: unknown) => {
      channelReady = null;
      throw error;
    });
    return channelReady;
  }

  async function runOnce(): Promise<RescheduleResult> {
    const settings = await getSettings();
    if (!settings.taskReminders) return { status: 'disabled', cancelled: await cancelAll() };
    if (!(await deps.notifications.getPermissionsAsync()).granted) {
      return { status: 'no_permission', cancelled: await cancelAll() };
    }

    const tasks = deps.businesses.listIds().flatMap((id) => deps.tasks.listByBusiness(id));
    const plan = planTaskReminders(tasks, settings, deps.clock.now());
    const wanted = new Map(plan.map((group) => [reminderId(group.date), group]));
    const contents = new Map(plan.map((group) => [reminderId(group.date), contentOf(group)]));

    const kept = new Set<string>();
    let cancelled = 0;
    for (const item of await ours()) {
      const content = contents.get(item.identifier);
      if (content && item.content.data?.fingerprint === content.data.fingerprint) {
        kept.add(item.identifier);
        continue;
      }
      await deps.notifications.cancelScheduledNotificationAsync(item.identifier);
      if (!content) cancelled += 1;
    }

    const missing = [...wanted].filter(([id]) => !kept.has(id));
    if (missing.length > 0) await ensureChannel();
    for (const [identifier, group] of missing) {
      await deps.notifications.scheduleNotificationAsync({
        identifier,
        content: contents.get(identifier)!,
        trigger: {
          date: group.fireAt,
          ...(deps.notifications.setNotificationChannelAsync
            ? { channelId: REMINDER_CHANNEL_ID }
            : {}),
        },
      });
    }
    return { status: 'scheduled', scheduled: missing.length, cancelled, kept: kept.size };
  }

  /**
   * Hatırlatmaları güncel görevlere ve ayarlara uydurur. Aynı anda tek planlama çalışır; sürerken
   * gelen istek bitince bir kez daha çalışır (arada değişen görevler de girsin diye).
   */
  function reschedule(): Promise<RescheduleResult> {
    if (running) {
      rerun = true;
      return running;
    }
    running = (async () => {
      try {
        let result: RescheduleResult;
        do {
          rerun = false;
          result = await runOnce();
        } while (rerun);
        return result;
      } finally {
        running = null;
      }
    })();
    return running;
  }

  /** Kendiliğinden başlayan planlama: hatası bildirilir, çağırana fırlatılmaz. */
  const rescheduleInBackground = () => {
    reschedule().catch((error: unknown) =>
      reportError(error, { layer: 'service', feature: 'notifications', operation: 'reschedule' }),
    );
  };

  const clearPending = () => {
    if (pending !== null) timer.clearTimeout(pending);
    pending = null;
  };

  return withServiceErrors(
    {
      getSettings,

      /** Ayarı değiştirir, kaydeder ve hatırlatmaları yeniden kurar. Geçersiz değer fırlatır. */
      async updateSettings(changes: Partial<NotificationSettings>) {
        const save = saving.then(async () => {
          const merged = notificationSettingsSchema.parse({ ...(await getSettings()), ...changes });
          await deps.storage.setItemAsync(SETTINGS_KEY, JSON.stringify(merged));
          return merged;
        });
        saving = save.catch(() => {});
        const next = await save;
        await reschedule();
        return next;
      },

      /**
       * Kaydedilen ayarı siler; sonraki okuma varsayılanı döner. Hesap değişince ve hesap
       * silinince çağrılır: başka hesap önceki hesabın saatini ve sessiz saatlerini devralmasın.
       * Sürmekte olan bir kaydın arkasından çalışır. Hatırlatmaları yeniden kurmaz.
       */
      async resetSettings(): Promise<void> {
        const reset = saving.then(() => deps.storage.deleteItemAsync(SETTINGS_KEY));
        saving = reset.catch(() => {});
        await reset;
      },

      /** Telefonun bildirim izni; izin penceresi açmaz. */
      getPermission: () => deps.notifications.getPermissionsAsync(),

      /** Telefonun izin penceresini açar. İzin verilince `reschedule` çağrılmalı. */
      requestPermission: () => deps.notifications.requestPermissionsAsync(),

      reschedule,

      /** Kurulu bütün görev hatırlatmalarını siler (ör. oturum kapanınca). */
      cancelAll,

      /** Yerel kayıtları dinler ve ilk planlamayı yapar. İkinci çağrı bir şey yapmaz. */
      start(): void {
        if (unsubscribe) return;
        const stop = deps.localChanges?.subscribe(() => {
          clearPending();
          pending = timer.setTimeout(() => {
            pending = null;
            rescheduleInBackground();
          }, delay);
        });
        unsubscribe = () => stop?.();
        rescheduleInBackground();
      },

      /** Dinlemeyi ve bekleyen planlamayı bırakır; kurulu hatırlatmalara dokunmaz. */
      stop(): void {
        unsubscribe?.();
        unsubscribe = null;
        clearPending();
      },
    },
    { feature: 'notifications' },
  );
}

export type LocalNotificationService = ReturnType<typeof createLocalNotificationService>;
