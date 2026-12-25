import {
  BACKGROUND_INTERVAL_MINUTES,
  BACKGROUND_TASK_NAME,
  type BackgroundRegistrationDeps,
  createBackgroundRegistration,
} from './backgroundTasks';

jest.mock('expo-background-task', () => ({
  BackgroundTaskStatus: { Restricted: 1, Available: 2 },
  BackgroundTaskResult: { Success: 1, Failed: 2 },
  getStatusAsync: jest.fn(),
  registerTaskAsync: jest.fn(),
  unregisterTaskAsync: jest.fn(),
}));
jest.mock('expo-task-manager', () => ({
  defineTask: jest.fn(),
  isTaskDefined: jest.fn(),
  isTaskRegisteredAsync: jest.fn(),
}));
jest.mock('./index', () => ({ getBackgroundTaskService: jest.fn() }));
jest.mock('../../lib/observability/report', () => ({ reportError: jest.fn() }));

const { reportError } = jest.requireMock<{ reportError: jest.Mock }>(
  '../../lib/observability/report',
);

function setup(options: { status?: number; registered?: boolean; ok?: boolean } = {}) {
  const tasks = new Map<string, () => Promise<unknown>>();
  let registered = options.registered ?? false;
  const deps = {
    taskManager: {
      defineTask: jest.fn((name: string, executor: () => Promise<unknown>) => {
        tasks.set(name, executor);
      }),
      isTaskDefined: jest.fn((name: string) => tasks.has(name)),
      isTaskRegisteredAsync: jest.fn(async () => registered),
    },
    backgroundTask: {
      getStatusAsync: jest.fn(async () => options.status ?? 2),
      registerTaskAsync: jest.fn(async () => {
        registered = true;
      }),
      unregisterTaskAsync: jest.fn(async () => {
        registered = false;
      }),
    },
    run: jest.fn(async () => ({ ok: options.ok ?? true })),
  };
  const registration = createBackgroundRegistration(deps as unknown as BackgroundRegistrationDeps);
  return { deps, tasks, registration };
}

beforeEach(() => reportError.mockClear());

describe('backgroundTasks', () => {
  it('görev bir kez tanımlanır; çalışınca zincirin sonucunu bildirir', async () => {
    const { deps, tasks, registration } = setup();
    registration.define();
    registration.define();
    expect(deps.taskManager.defineTask).toHaveBeenCalledTimes(1);

    await expect(tasks.get(BACKGROUND_TASK_NAME)!()).resolves.toBe(1);
    expect(deps.run).toHaveBeenCalledTimes(1);

    const failing = setup({ ok: false });
    failing.registration.define();
    await expect(failing.tasks.get(BACKGROUND_TASK_NAME)!()).resolves.toBe(2);
  });

  it('kullanılabilirse ve kayıtlı değilse en az aralıkla kaydeder', async () => {
    const { deps, registration } = setup();
    await registration.register();
    await registration.register();
    expect(deps.backgroundTask.registerTaskAsync).toHaveBeenCalledTimes(1);
    expect(deps.backgroundTask.registerTaskAsync).toHaveBeenCalledWith(BACKGROUND_TASK_NAME, {
      minimumInterval: BACKGROUND_INTERVAL_MINUTES,
    });
  });

  it('telefon kısıtlıyorsa kaydetmez', async () => {
    const { deps, registration } = setup({ status: 1 });
    await registration.register();
    expect(deps.backgroundTask.registerTaskAsync).not.toHaveBeenCalled();
  });

  it('kayıtlıysa kaldırır, değilse bir şey yapmaz', async () => {
    const { deps, registration } = setup({ registered: true });
    await registration.unregister();
    await registration.unregister();
    expect(deps.backgroundTask.unregisterTaskAsync).toHaveBeenCalledTimes(1);
  });

  it('kayıt hatası fırlatılmaz, bildirilir', async () => {
    const { deps, registration } = setup();
    deps.backgroundTask.getStatusAsync.mockRejectedValueOnce(new Error('modül yok'));
    await expect(registration.register()).resolves.toBeUndefined();
    expect(reportError).toHaveBeenCalledWith(expect.any(Error), {
      layer: 'service',
      feature: 'background',
      operation: 'registerBackgroundRefresh',
    });
  });
});
