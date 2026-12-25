import type { ContentFeedbackClient } from '../../data/api/content-feedback.client';
import { SyncRequestError } from '../../data/api/sync.client';
import { createContentFeedbackQueueRepository } from '../../data/repositories/ContentFeedbackQueueRepository';
import type {
  ContentFeedbackInput,
  ContentFeedbackPayload,
} from '../../domain/reference/content-feedback';
import { createFixedClock } from '../../lib/clock';
import { type ErrorReporter, setErrorReporter } from '../../lib/observability/report';
import { createTestDatabase } from '../../test-utils/test-database';

import { createContentFeedbackService, MAX_FEEDBACK_ATTEMPTS } from './ContentFeedbackService';

jest.mock('expo-secure-store', () => ({}));

const NOW = '2026-12-25T09:00:00.000Z';
const input: ContentFeedbackInput = {
  content: { type: 'rule', ruleId: 'spring-check' },
  reason: 'too_early',
  comment: ' Bizde mart sonunda yapılır ',
  climateProfileCode: 'karadeniz_dogu',
  suggestedOn: '2027-03-01',
};

const network = () => new SyncRequestError('network', 'Sunucuya ulaşılamadı');
const server = (status: number) =>
  new SyncRequestError('server', `Sunucu hatası (${status})`, status);

function setup() {
  const queue = createContentFeedbackQueueRepository(createTestDatabase());
  const clock = createFixedClock(NOW);
  let n = 0;
  const outcomes: (Error | null)[] = [];
  const send = jest.fn<Promise<void>, [ContentFeedbackPayload]>(async () => {
    const outcome = outcomes.shift();
    if (outcome) throw outcome;
  });
  const client: ContentFeedbackClient = { send };
  const service = createContentFeedbackService({
    client,
    queue,
    clock,
    createId: () => `00000000-0000-4000-8000-00000000000${++n}`,
  });
  /** Sıradaki gönderimlerin sonucu: `null` başarı, hata o hatayla reddedilir. */
  const willRespond = (...next: (Error | null)[]) => outcomes.push(...next);
  return { queue, clock, send, service, willRespond };
}

const reporter = jest.fn<ReturnType<ErrorReporter>, Parameters<ErrorReporter>>();
beforeAll(() => setErrorReporter(reporter));
afterAll(() => setErrorReporter(undefined));
beforeEach(() => reporter.mockClear());

describe('ContentFeedbackService.submit', () => {
  it('bağlantı varsa gönderir, kuyrukta bir şey kalmaz', async () => {
    const { send, service, queue } = setup();

    await expect(service.submit(input)).resolves.toEqual({
      id: '00000000-0000-4000-8000-000000000001',
      status: 'sent',
    });
    expect(send).toHaveBeenCalledWith({
      id: '00000000-0000-4000-8000-000000000001',
      contentType: 'rule',
      contentKey: 'spring-check',
      reason: 'too_early',
      comment: 'Bizde mart sonunda yapılır',
      climateProfileCode: 'karadeniz_dogu',
      suggestedOn: '2027-03-01',
      createdAt: NOW,
    });
    expect(queue.count()).toBe(0);
  });

  it('çevrimdışıyken hata vermez, kuyruğa alır; deneme sayılmaz', async () => {
    const { service, queue, willRespond } = setup();
    willRespond(network());

    await expect(service.submit(input)).resolves.toMatchObject({ status: 'queued' });
    expect(queue.peek()).toEqual([
      expect.objectContaining({
        id: '00000000-0000-4000-8000-000000000001',
        attemptCount: 0,
        enqueuedAt: NOW,
      }),
    ]);
    expect(service.pendingCount()).toBe(1);
    expect(reporter).not.toHaveBeenCalled();
  });

  it('oturum yoksa (401) da kuyrukta bekler', async () => {
    const { service, queue, willRespond } = setup();
    willRespond(new SyncRequestError('unauthorized', 'Oturum gerekli', 401));

    await expect(service.submit(input)).resolves.toMatchObject({ status: 'queued' });
    expect(queue.count()).toBe(1);
  });

  it('referans öğesi için tablo:kod anahtarı gönderir', async () => {
    const { send, service } = setup();
    await service.submit({
      content: { type: 'reference_item', table: 'nectar_flows', code: 'kekik' },
      reason: 'not_applicable',
    });
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        contentType: 'reference_item',
        contentKey: 'nectar_flows:kekik',
        comment: null,
        climateProfileCode: null,
        suggestedOn: null,
      }),
    );
  });

  it('geçersiz form verisi hata fırlatır, kuyruğa bir şey yazılmaz', async () => {
    const { send, service, queue } = setup();
    await expect(service.submit({ ...input, comment: 'a'.repeat(501) })).rejects.toThrow();
    expect(send).not.toHaveBeenCalled();
    expect(queue.count()).toBe(0);
  });
});

describe('ContentFeedbackService.flush', () => {
  it('bağlantı gelince kuyruktakileri sırayla gönderir', async () => {
    const { send, service, clock, willRespond } = setup();
    willRespond(network(), network());
    await service.submit(input);
    clock.advance(1000);
    await service.submit({ ...input, reason: 'too_late' });

    await expect(service.flush()).resolves.toEqual({
      sent: ['00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002'],
      dropped: [],
      remaining: 0,
    });
    expect(send.mock.calls.slice(-2).map(([payload]) => payload.reason)).toEqual([
      'too_early',
      'too_late',
    ]);
  });

  it('kuyruk boşsa hiçbir şey göndermez', async () => {
    const { send, service } = setup();
    await expect(service.flush()).resolves.toEqual({ sent: [], dropped: [], remaining: 0 });
    expect(send).not.toHaveBeenCalled();
  });

  it('sunucu hatasında denemeyi sayar, sıradakileri sonraya bırakır', async () => {
    const { send, service, queue, clock, willRespond } = setup();
    willRespond(network(), network());
    await service.submit(input);
    clock.advance(1000);
    await service.submit(input);
    send.mockClear();
    willRespond(server(503));

    await expect(service.flush()).resolves.toEqual({ sent: [], dropped: [], remaining: 2 });
    expect(send).toHaveBeenCalledTimes(1);
    expect(queue.peek()[0]).toMatchObject({ attemptCount: 1, lastError: 'Sunucu hatası (503)' });
    expect(reporter).not.toHaveBeenCalled();
  });

  it('kalıcı ret (400, 422) kuyruktan düşürülür ve bildirilir, sıradaki gönderilir', async () => {
    const { service, clock, willRespond } = setup();
    willRespond(network(), network());
    await service.submit(input);
    clock.advance(1000);
    await service.submit(input);
    const rejection = server(422);
    willRespond(rejection, null);

    await expect(service.flush()).resolves.toEqual({
      sent: ['00000000-0000-4000-8000-000000000002'],
      dropped: ['00000000-0000-4000-8000-000000000001'],
      remaining: 0,
    });
    expect(reporter).toHaveBeenCalledWith(rejection, {
      layer: 'service',
      feature: 'reference',
      operation: 'flushFeedback',
    });
  });

  it(`sunucu hatası ${MAX_FEEDBACK_ATTEMPTS} denemede sürerse düşürülür`, async () => {
    const { service, queue, willRespond } = setup();
    willRespond(network());
    await service.submit(input);

    for (let i = 1; i < MAX_FEEDBACK_ATTEMPTS; i++) {
      willRespond(server(500));
      await service.flush();
    }
    expect(queue.peek()[0]?.attemptCount).toBe(MAX_FEEDBACK_ATTEMPTS - 1);

    willRespond(server(500));
    await expect(service.flush()).resolves.toMatchObject({ dropped: [expect.any(String)] });
    expect(queue.count()).toBe(0);
    expect(reporter).toHaveBeenCalledTimes(1);
  });

  it('beklenmeyen yanıt da deneme sayılır', async () => {
    const { service, queue, willRespond } = setup();
    willRespond(network());
    await service.submit(input);
    willRespond(new SyncRequestError('invalid_response', 'yanıt sözleşmeye uymuyor'));

    await service.flush();
    expect(queue.peek()[0]).toMatchObject({ attemptCount: 1 });
  });

  it('aynı anda tek gönderim çalışır', async () => {
    const { send, service, willRespond } = setup();
    willRespond(network());
    await service.submit(input);
    send.mockClear();

    const [a, b] = await Promise.all([service.flush(), service.flush()]);
    expect(a).toBe(b);
    expect(send).toHaveBeenCalledTimes(1);
  });
});
