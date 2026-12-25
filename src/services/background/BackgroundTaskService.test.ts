import { createFixedClock } from '../../lib/clock';

import { createBackgroundTaskService } from './BackgroundTaskService';

jest.mock('../../lib/observability/report', () => ({ reportError: jest.fn() }));

const { reportError } = jest.requireMock<{ reportError: jest.Mock }>(
  '../../lib/observability/report',
);

beforeEach(() => reportError.mockClear());

const START = '2027-03-01T03:00:00.000Z';

describe('BackgroundTaskService.run', () => {
  it('adımları sırayla, bir öncekinin bitmesini bekleyerek çalıştırır', async () => {
    const order: string[] = [];
    const clock = createFixedClock(START);
    const service = createBackgroundTaskService({
      clock,
      steps: [
        {
          name: 'sync',
          run: async () => {
            await Promise.resolve();
            clock.advance(1_500);
            order.push('sync');
          },
        },
        { name: 'calendar', run: () => void order.push('calendar') },
        { name: 'notifications', run: async () => void order.push('notifications') },
      ],
    });

    await expect(service.run()).resolves.toEqual({
      ok: true,
      startedAt: START,
      steps: [
        { name: 'sync', ok: true, durationMs: 1_500 },
        { name: 'calendar', ok: true, durationMs: 0 },
        { name: 'notifications', ok: true, durationMs: 0 },
      ],
    });
    expect(order).toEqual(['sync', 'calendar', 'notifications']);
  });

  it('bir adımın hatası (eşzamanlı ya da değil) sonrakileri durdurmaz ve bildirilir', async () => {
    const last = jest.fn();
    const service = createBackgroundTaskService({
      clock: createFixedClock(START),
      steps: [
        { name: 'sync', run: () => Promise.reject(new Error('ağ yok')) },
        {
          name: 'calendar',
          run: () => {
            throw new Error('kural');
          },
        },
        { name: 'notifications', run: last },
      ],
    });

    const result = await service.run();

    expect(result.ok).toBe(false);
    expect(result.steps.map(({ name, ok }) => [name, ok])).toEqual([
      ['sync', false],
      ['calendar', false],
      ['notifications', true],
    ]);
    expect(last).toHaveBeenCalledTimes(1);
    expect(reportError).toHaveBeenCalledTimes(2);
    expect(reportError).toHaveBeenCalledWith(expect.any(Error), {
      layer: 'service',
      feature: 'background',
      operation: 'calendar',
    });
  });

  it('sürerken gelen çağrı aynı çalışmayı bekler; bitince yeni çalışma başlar', async () => {
    let release: () => void = () => undefined;
    const step = jest.fn(
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
        }),
    );
    const service = createBackgroundTaskService({
      clock: createFixedClock(START),
      steps: [{ name: 'sync', run: step }],
    });

    const first = service.run();
    const second = service.run();
    await Promise.resolve();
    release();
    expect(await first).toBe(await second);
    expect(step).toHaveBeenCalledTimes(1);

    const third = service.run();
    await Promise.resolve();
    release();
    await third;
    expect(step).toHaveBeenCalledTimes(2);
  });
});
