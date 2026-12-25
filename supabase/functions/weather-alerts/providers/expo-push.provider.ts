import { z } from 'zod';

/**
 * Expo Push API (https://docs.expo.dev/push-notifications/sending-notifications/). Tek istekte en
 * çok 100 bildirim; yanıt, gönderilen sırayla bir "bilet" listesidir. Erişim belirteci istenmez
 * (Expo panelinde "enhanced security" açılırsa `EXPO_ACCESS_TOKEN` eklenmelidir; şimdilik yok).
 */
export const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
export const EXPO_PUSH_BATCH_SIZE = 100;

export interface PushMessage {
  to: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  sound?: 'default';
}

/** Bir bildirimin sonucu. `deviceNotRegistered`: uygulama kaldırılmış ya da belirteç ölmüş. */
export type PushTicket =
  { status: 'ok' } | { status: 'error'; message: string; deviceNotRegistered: boolean };

export interface PushProvider {
  /** En çok `EXPO_PUSH_BATCH_SIZE` bildirim; sonuçlar aynı sırayla. İstek başarısızsa reddedilir. */
  send(messages: readonly PushMessage[]): Promise<PushTicket[]>;
}

const responseSchema = z.object({
  data: z.array(
    z.object({
      status: z.enum(['ok', 'error']),
      message: z.string().optional(),
      details: z.object({ error: z.string().optional() }).loose().optional(),
    }),
  ),
});

export function createExpoPushProvider(fetchFn: typeof fetch = fetch): PushProvider {
  return {
    async send(messages) {
      if (messages.length === 0) return [];
      if (messages.length > EXPO_PUSH_BATCH_SIZE) {
        throw new Error(`Expo push: tek istekte en çok ${EXPO_PUSH_BATCH_SIZE} bildirim.`);
      }
      const res = await fetchFn(EXPO_PUSH_URL, {
        method: 'POST',
        headers: {
          accept: 'application/json',
          'accept-encoding': 'gzip, deflate',
          'content-type': 'application/json',
        },
        body: JSON.stringify(messages),
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) throw new Error(`Expo push yanıtı ${res.status}`);
      const parsed = responseSchema.safeParse(await res.json());
      if (!parsed.success || parsed.data.data.length !== messages.length) {
        throw new Error('Expo push yanıtı beklenen biçimde değil.');
      }
      return parsed.data.data.map((ticket): PushTicket =>
        ticket.status === 'ok'
          ? { status: 'ok' }
          : {
              status: 'error',
              message: ticket.message ?? 'bilinmeyen hata',
              deviceNotRegistered: ticket.details?.error === 'DeviceNotRegistered',
            },
      );
    },
  };
}
