import type { Clock } from '../../lib/clock';
import { reportError } from '../../lib/observability/report';
import { withServiceErrors } from '../../lib/observability/withServiceErrors';

// Arka plan görev koordinatörü (TODO.md T5.7): periyodik işi bir servis çağrıları zinciri olarak
// sırayla çalıştırır (senkron → takvim görevleri → hatırlatmalar). Bir adımın hatası bildirilir ve
// sonraki adımlar yine çalışır: ör. senkron düşse de yerel görevler ve hatırlatmalar güncellenir.
// Koordinatör ne zaman çalışacağını bilmez; işletim sistemi kaydı (`backgroundTasks.ts`) ya da
// uygulama içi bir tetikleyici `run()`'ı çağırır.

export interface BackgroundStep {
  /** Hata etiketinde ve sonuçta görünen ad (ör. `sync`). */
  name: string;
  run(): unknown;
}

export interface StepResult {
  name: string;
  ok: boolean;
  durationMs: number;
}

export interface BackgroundRunResult {
  /** Bütün adımlar hatasız bitti mi. */
  ok: boolean;
  startedAt: string;
  steps: StepResult[];
}

export interface BackgroundTaskDeps {
  steps: readonly BackgroundStep[];
  clock: Clock;
}

export function createBackgroundTaskService({ steps, clock }: BackgroundTaskDeps) {
  let running: Promise<BackgroundRunResult> | null = null;

  async function runStep(step: BackgroundStep): Promise<StepResult> {
    const started = clock.now().getTime();
    let ok = true;
    try {
      await step.run();
    } catch (error) {
      ok = false;
      reportError(error, { layer: 'service', feature: 'background', operation: step.name });
    }
    return { name: step.name, ok, durationMs: clock.now().getTime() - started };
  }

  async function runAll(): Promise<BackgroundRunResult> {
    const startedAt = clock.now().toISOString();
    const results: StepResult[] = [];
    for (const step of steps) results.push(await runStep(step));
    return { ok: results.every((result) => result.ok), startedAt, steps: results };
  }

  return withServiceErrors(
    {
      /**
       * Adımları sırayla bir kez çalıştırır; hiç fırlatmaz. Zaten çalışıyorsa yenisini başlatmaz,
       * süren çalışmanın sonucunu döner (işletim sistemi ve uygulama aynı anda tetiklerse).
       */
      run(): Promise<BackgroundRunResult> {
        running ??= runAll().finally(() => {
          running = null;
        });
        return running;
      },
    },
    { feature: 'background' },
  );
}

export type BackgroundTaskService = ReturnType<typeof createBackgroundTaskService>;
