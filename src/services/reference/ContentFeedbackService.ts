import {
  type ContentFeedbackClient,
  isPermanentFeedbackRejection,
} from '../../data/api/content-feedback.client';
import { SyncRequestError } from '../../data/api/sync.client';
import type { ContentFeedbackQueueRepository } from '../../data/repositories';
import {
  type ContentFeedbackInput,
  type ContentFeedbackPayload,
  contentFeedbackInputSchema,
  toFeedbackPayload,
} from '../../domain/reference/content-feedback';
import type { Clock } from '../../lib/clock';
import { reportError } from '../../lib/observability/report';
import { withServiceErrors } from '../../lib/observability/withServiceErrors';

// İçerik geri bildirimi servisi (TODO.md T4.3): "Bu öneri bölgemde farklı". Geri bildirim önce
// telefondaki kuyruğa yazılır, sonra gönderilir; böylece uygulama kapansa da kaybolmaz. Bağlantı
// yoksa kuyrukta bekler, her başarılı senkrondan sonra (`src/services/sync/index.ts` →
// `afterSync`) yeniden denenir. Kimlik telefonda üretildiği için tekrar gönderim sunucuda ikinci
// kayıt açmaz. Servis UI'dan bağımsızdır; form bileşeni (FeedbackModal) yalnızca içeriği,
// nedeni ve notu verir.

const TAGS = { layer: 'service', feature: 'reference' } as const;
const BATCH_SIZE = 50;
/** Sunucu hatası bu kadar denemeden sonra sürerse geri bildirim kuyruktan düşürülür. */
export const MAX_FEEDBACK_ATTEMPTS = 10;

export interface SubmitFeedbackResult {
  id: string;
  /** `sent`: sunucuya ulaştı. `queued`: telefonda bekliyor, sonra gönderilecek. */
  status: 'sent' | 'queued';
}

export interface FlushFeedbackResult {
  /** Bu çalıştırmada gönderilen geri bildirimler. */
  sent: string[];
  /** Sunucunun kalıcı olarak reddettiği ya da çok kez başarısız olduğu için düşürülenler. */
  dropped: string[];
  /** Kuyrukta kalan geri bildirim sayısı. */
  remaining: number;
}

export interface ContentFeedbackServiceDeps {
  client: ContentFeedbackClient;
  queue: ContentFeedbackQueueRepository;
  clock: Clock;
  createId: () => string;
}

/** Bağlantı, oturum ya da sürüm sorunu: kuyruk olduğu gibi bekler, deneme sayılmaz. */
const isWaitError = (error: unknown) =>
  error instanceof SyncRequestError &&
  (error.kind === 'network' || error.kind === 'unauthorized' || error.kind === 'update_required');

export function createContentFeedbackService(deps: ContentFeedbackServiceDeps) {
  const { client, queue } = deps;
  let running: Promise<FlushFeedbackResult> | null = null;

  const drop = (id: string, error: unknown, result: FlushFeedbackResult) => {
    queue.remove(id);
    result.dropped.push(id);
    reportError(error, { ...TAGS, operation: 'flushFeedback' });
  };

  const flushOnce = async (): Promise<FlushFeedbackResult> => {
    const result: FlushFeedbackResult = { sent: [], dropped: [], remaining: 0 };
    for (;;) {
      const batch = queue.peek<ContentFeedbackPayload>(BATCH_SIZE);
      if (batch.length === 0) break;
      for (const entry of batch) {
        try {
          await client.send(entry.payload);
          queue.remove(entry.id);
          result.sent.push(entry.id);
        } catch (error) {
          if (isPermanentFeedbackRejection(error)) {
            drop(entry.id, error, result);
            continue;
          }
          if (isWaitError(error)) return { ...result, remaining: queue.count() };
          // Sunucu hatası ya da beklenmeyen yanıt: deneme sayılır, sıradakiler sonraya kalır.
          if (entry.attemptCount + 1 >= MAX_FEEDBACK_ATTEMPTS) {
            drop(entry.id, error, result);
            continue;
          }
          queue.markFailed(entry.id, error instanceof Error ? error.message : String(error));
          return { ...result, remaining: queue.count() };
        }
      }
    }
    return { ...result, remaining: queue.count() };
  };

  const flush = (): Promise<FlushFeedbackResult> => {
    running ??= flushOnce().finally(() => {
      running = null;
    });
    return running;
  };

  return withServiceErrors(
    {
      /**
       * Geri bildirimi doğrular, kuyruğa yazar ve göndermeyi dener. Bağlantı yoksa hata vermez,
       * `queued` döner. Geçersiz form verisi (ör. 500 karakterden uzun not) hata fırlatır.
       */
      async submit(input: ContentFeedbackInput): Promise<SubmitFeedbackResult> {
        const feedback = contentFeedbackInputSchema.parse(input);
        const now = deps.clock.now().toISOString();
        const payload = toFeedbackPayload(feedback, deps.createId(), now);
        queue.enqueue({ ...payload }, now);
        const { sent } = await flush();
        return { id: payload.id, status: sent.includes(payload.id) ? 'sent' : 'queued' };
      },

      /**
       * Kuyruktaki geri bildirimleri sırayla gönderir. Aynı anda tek gönderim çalışır; ikinci
       * çağrı sürenin sonucunu bekler. Bağlantı yoksa kuyruk olduğu gibi kalır, hata fırlatmaz.
       */
      flush,

      /** Kuyrukta bekleyen geri bildirim sayısı. */
      pendingCount: (): number => queue.count(),
    },
    { feature: 'reference' },
  );
}

export type ContentFeedbackService = ReturnType<typeof createContentFeedbackService>;
