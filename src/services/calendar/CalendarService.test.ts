import { createRepositories } from '../../data/repositories';
import { taskSchema } from '../../domain/entities/task';
import { createFixedClock } from '../../lib/clock';
import { setErrorReporter } from '../../lib/observability/report';
import { IDS } from '../../test-utils/domain-fixtures';
import { createTask } from '../../test-utils/task-mock';
import { createTestDatabase } from '../../test-utils/test-database';

import { createCalendarService } from './CalendarService';

jest.mock('expo-sqlite', () => ({ openDatabaseSync: jest.fn() }));

function setup(overrides: Parameters<typeof createTask>[0] = {}) {
  const clock = createFixedClock(new Date(2026, 11, 25, 9));
  const repos = createRepositories(createTestDatabase(), clock);
  const { createdAt: _c, updatedAt: _u, deletedAt: _d, ...task } = createTask(overrides);
  repos.tasks.create(task);
  const listeners = new Set<() => void>();
  const materializeBusiness = jest.fn();
  const service = createCalendarService({
    ...repos,
    materializer: { materializeBusiness },
    refreshTriggers: [
      (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    ],
    clock,
  });
  const saved = () => taskSchema.parse(repos.tasks.getById(IDS.record));
  const trigger = () => listeners.forEach((listener) => listener());
  return { clock, service, saved, trigger, materializeBusiness };
}

describe('CalendarService', () => {
  afterEach(() => setErrorReporter(undefined));

  it('tamamlar ve geri alır; ikinci tamamlama zamanı değiştirmez', () => {
    const { clock, service, saved } = setup();
    service.complete(IDS.record);
    const completedAt = clock.now().toISOString();
    expect(saved()).toMatchObject({ status: 'done', completedAt });

    clock.advance(60_000);
    service.complete(IDS.record);
    expect(saved().completedAt).toBe(completedAt);

    service.reopen(IDS.record);
    expect(saved()).toMatchObject({ status: 'pending', completedAt: null });
  });

  it('erteler: seçeneklerin günleri şema kuralını sağlar, gecikmiş görevde bugünden sayılır', () => {
    const { service, saved } = setup({ dueOn: '2026-12-01' });
    expect(service.snoozeOptions(saved())).toEqual([
      { days: 1, date: '2026-12-26' },
      { days: 3, date: '2026-12-28' },
      { days: 7, date: '2027-01-01' },
    ]);
    service.snooze(IDS.record, 3);
    expect(saved()).toMatchObject({ status: 'snoozed', snoozedUntil: '2026-12-28' });

    service.complete(IDS.record);
    expect(saved()).toMatchObject({ status: 'done', snoozedUntil: null });
  });

  it('kapatır ve geri alır', () => {
    const { service, saved } = setup();
    service.dismiss(IDS.record);
    expect(saved().status).toBe('dismissed');
    service.reopen(IDS.record);
    expect(saved().status).toBe('pending');
  });

  it('açık olmayan görev ertelenmez; olmayan görevde hata bildirilir ve fırlatılır', () => {
    const report = jest.fn();
    setErrorReporter(report);
    const { service, saved } = setup();
    service.complete(IDS.record);
    expect(() => service.snooze(IDS.record, 1)).toThrow('ertelenemez');
    expect(saved().status).toBe('done');
    expect(() => service.complete('yok')).toThrow('bulunamadı');
    expect(report).toHaveBeenCalledTimes(2);
  });

  it('bugünün işleri: önce günü geçmiş, sonra bugünkü açık görevler', () => {
    const { service } = setup();
    const tasks = [
      createTask({ id: 'bugun' }),
      createTask({ id: 'yarin', dueOn: '2026-12-26' }),
      createTask({ id: 'gecikmis', dueOn: '2026-12-20' }),
      createTask({ id: 'yapilmis', status: 'done', completedAt: '2026-12-25T09:00:00.000Z' }),
    ];
    const due = service.dueTasks({ tasks, apiaries: [], hives: [] }, service.today());
    expect(due.map((task) => task.id)).toEqual(['gecikmis', 'bugun']);
    expect(service.describe({ tasks: [], apiaries: [], hives: [] })).toBeNull();
  });

  it('ekran açıkken hemen ve her tetikte üretir; hata ekranı durdurmaz; bırakılınca durur', () => {
    const { service, trigger, materializeBusiness } = setup();
    const onRefresh = jest.fn();
    const stop = service.startRefreshing(IDS.business, onRefresh);
    expect(materializeBusiness).toHaveBeenCalledWith(IDS.business);
    expect(onRefresh).toHaveBeenCalledTimes(1);

    materializeBusiness.mockImplementation(() => {
      throw new Error('kural hatası');
    });
    trigger();
    expect(onRefresh).toHaveBeenCalledTimes(2);

    stop();
    trigger();
    expect(materializeBusiness).toHaveBeenCalledTimes(2);
  });
});
