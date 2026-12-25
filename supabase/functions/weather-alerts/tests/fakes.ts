import type { LogSink } from '../../_shared/observability/logger.ts';
import { createLogger } from '../../_shared/observability/logger.ts';
import type { PushMessage, PushProvider, PushTicket } from '../providers/expo-push.provider.ts';
import type { PushTokenRepository, PushTokenRow } from '../repositories/push-token.repository.ts';

export function memoryLogger() {
  const lines: { level: string; entry: Record<string, unknown> }[] = [];
  const sink: LogSink = (level, line) => lines.push({ level, entry: JSON.parse(line) });
  return { logger: createLogger({ function: 'weather-alerts' }, { sink }), lines };
}

export function fakeTokens(rows: PushTokenRow[] = [], failDelete = false) {
  const deleted: string[][] = [];
  const requested: string[][] = [];
  const repo: PushTokenRepository = {
    listForUsers: (ids) => {
      requested.push([...ids]);
      return Promise.resolve(rows.filter((r) => ids.includes(r.userId)));
    },
    deleteTokens: (tokens) => {
      deleted.push([...tokens]);
      return failDelete ? Promise.reject(new Error('db')) : Promise.resolve();
    },
  };
  return { repo, deleted, requested };
}

/** Her bildirime `ticketFor`'un verdiği bileti döner; `failBatch` sıradaki istek reddedilir. */
export function fakeProvider(
  ticketFor: (m: PushMessage) => PushTicket = () => ({ status: 'ok' }),
  failBatches: number[] = [],
) {
  const batches: PushMessage[][] = [];
  const provider: PushProvider = {
    send: (messages) => {
      const index = batches.push([...messages]) - 1;
      if (failBatches.includes(index)) return Promise.reject(new Error('ağ'));
      return Promise.resolve(messages.map(ticketFor));
    },
  };
  return { provider, batches };
}

/** Yarını (2027-04-11) içeren, `weather_cache.payload` biçiminde tahmin. */
export function payload(
  tomorrow: { min?: number | null; max?: number | null; gust?: number | null } = {},
  date = '2027-04-11',
) {
  return {
    timezone: 'Europe/Istanbul',
    utcOffsetSeconds: 10800,
    current: null,
    hourly: [],
    daily: [
      { date: '2027-04-10', temperatureMin: 5, temperatureMax: 18, windGustsMax: 20 },
      {
        date,
        temperatureMin: tomorrow.min === undefined ? 6 : tomorrow.min,
        temperatureMax: tomorrow.max === undefined ? 20 : tomorrow.max,
        windGustsMax: tomorrow.gust === undefined ? 25 : tomorrow.gust,
      },
    ],
  };
}

/** Türkiye saatiyle 2027-04-10 18:00 (cron saati). */
export const NOW = '2027-04-10T15:00:00Z';
