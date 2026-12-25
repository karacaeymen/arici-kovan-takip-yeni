import type { Logger } from '../../_shared/observability/logger.ts';
import {
  EXPO_PUSH_BATCH_SIZE,
  type PushMessage,
  type PushProvider,
} from '../providers/expo-push.provider.ts';
import type { PushTokenRepository } from '../repositories/push-token.repository.ts';

/** Gönderim özeti; `deadTokens` Expo'nun "kayıtlı değil" dediği belirteç sayısıdır. */
export interface SendSummary {
  sent: number;
  failed: number;
  deadTokens: number;
  /** Silinen ölü belirteç sayısı (silme kapalıysa 0). */
  prunedTokens: number;
}

export interface PushSenderService {
  /**
   * Bildirimleri 100'lük gruplarla gönderir. Bir grubun isteği başarısız olursa o grup `failed`
   * sayılır, sonrakiler yine gönderilir; hiç fırlatmaz (silme hatası dahil, loglanır).
   */
  send(messages: readonly PushMessage[]): Promise<SendSummary>;
}

/**
 * Push gönderimi; hangi bildirimin neden gönderildiğini bilmez (`alert-evaluator.service.ts`).
 * `pruneDeadTokens` açıksa ölü belirteçler `push_tokens`'tan silinir.
 */
export function createPushSenderService(deps: {
  provider: PushProvider;
  tokens: PushTokenRepository;
  logger: Logger;
  pruneDeadTokens: boolean;
}): PushSenderService {
  return {
    async send(messages) {
      const summary: SendSummary = { sent: 0, failed: 0, deadTokens: 0, prunedTokens: 0 };
      const dead: string[] = [];
      for (let i = 0; i < messages.length; i += EXPO_PUSH_BATCH_SIZE) {
        const batch = messages.slice(i, i + EXPO_PUSH_BATCH_SIZE);
        let tickets;
        try {
          tickets = await deps.provider.send(batch);
        } catch (error) {
          summary.failed += batch.length;
          deps.logger.warn('push_batch_failed', { size: batch.length, error });
          continue;
        }
        tickets.forEach((ticket, index) => {
          if (ticket.status === 'ok') {
            summary.sent += 1;
            return;
          }
          summary.failed += 1;
          const message = batch[index];
          if (ticket.deviceNotRegistered && message) dead.push(message.to);
          else deps.logger.warn('push_ticket_error', { message: ticket.message });
        });
      }
      summary.deadTokens = dead.length;
      if (deps.pruneDeadTokens && dead.length > 0) {
        try {
          await deps.tokens.deleteTokens(dead);
          summary.prunedTokens = dead.length;
        } catch (error) {
          deps.logger.warn('push_token_prune_failed', { count: dead.length, error });
        }
      }
      return summary;
    },
  };
}
