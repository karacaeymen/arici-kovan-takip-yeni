import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';

import { reportError } from '../../lib/observability/report';

import { getBackgroundTaskService } from './index';

// İşletim sistemine periyodik arka plan görevi kaydı (TODO.md T5.7). Telefon uygun gördüğü
// zaman (şarj, ağ, pil durumuna göre; iOS'ta çoğunlukla gece) koordinatör zincirini çalıştırır:
// senkron → takvim görevleri → hatırlatmalar. Süre kesin değildir, en az aralıktır.
//
// Görev tanımı (`defineBackgroundTask`) uygulama paketinin en başında çalışmalı: telefon
// uygulamayı arka planda ekransız başlattığında da tanım hazır olsun. Bu yüzden kök
// `app/_layout.tsx` tarafından modül düzeyinde çağrılır (eslint.config.js route istisnası).
// Kayıt oturuma bağlıdır: girişte `registerBackgroundRefresh`, çıkışta `unregister…`.

export const BACKGROUND_TASK_NAME = 'arici-background-refresh';
/** İki çalışma arasındaki en az süre (dakika). Telefon daha seyrek çalıştırabilir. */
export const BACKGROUND_INTERVAL_MINUTES = 6 * 60;

export interface BackgroundRegistrationDeps {
  taskManager: Pick<typeof TaskManager, 'defineTask' | 'isTaskDefined' | 'isTaskRegisteredAsync'>;
  backgroundTask: Pick<
    typeof BackgroundTask,
    'getStatusAsync' | 'registerTaskAsync' | 'unregisterTaskAsync'
  >;
  /** Zinciri bir kez çalıştırır (`BackgroundTaskService.run`). */
  run(): Promise<{ ok: boolean }>;
}

const TAGS = { layer: 'service', feature: 'background' } as const;

export function createBackgroundRegistration(deps: BackgroundRegistrationDeps) {
  const { taskManager, backgroundTask } = deps;

  /** Hata fırlatmayan sarmalayıcı: kayıt işleri oturum akışını durdurmamalı. */
  const safely = async (operation: string, work: () => Promise<void>) => {
    try {
      await work();
    } catch (error) {
      reportError(error, { ...TAGS, operation });
    }
  };

  return {
    /** Görevi tanımlar; ikinci çağrı bir şey yapmaz. */
    define(): void {
      if (taskManager.isTaskDefined(BACKGROUND_TASK_NAME)) return;
      taskManager.defineTask(BACKGROUND_TASK_NAME, async () => {
        const result = await deps.run();
        return result.ok
          ? BackgroundTask.BackgroundTaskResult.Success
          : BackgroundTask.BackgroundTaskResult.Failed;
      });
    },

    /** Telefon izin veriyorsa (Düşük Güç Modu vb. kısıtlamıyorsa) periyodik görevi kaydeder. */
    register: () =>
      safely('registerBackgroundRefresh', async () => {
        const status = await backgroundTask.getStatusAsync();
        if (status !== BackgroundTask.BackgroundTaskStatus.Available) return;
        if (await taskManager.isTaskRegisteredAsync(BACKGROUND_TASK_NAME)) return;
        await backgroundTask.registerTaskAsync(BACKGROUND_TASK_NAME, {
          minimumInterval: BACKGROUND_INTERVAL_MINUTES,
        });
      }),

    /** Kayıtlıysa periyodik görevi kaldırır (ör. çıkıştan önce). */
    unregister: () =>
      safely('unregisterBackgroundRefresh', async () => {
        if (!(await taskManager.isTaskRegisteredAsync(BACKGROUND_TASK_NAME))) return;
        await backgroundTask.unregisterTaskAsync(BACKGROUND_TASK_NAME);
      }),
  };
}

const registration = createBackgroundRegistration({
  taskManager: TaskManager,
  backgroundTask: BackgroundTask,
  run: () => getBackgroundTaskService().run(),
});

export const defineBackgroundTask = registration.define;
export const registerBackgroundRefresh = registration.register;
export const unregisterBackgroundRefresh = registration.unregister;
