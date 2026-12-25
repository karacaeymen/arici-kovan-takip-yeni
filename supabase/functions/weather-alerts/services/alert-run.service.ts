import { type Clock, systemClock } from '../../_shared/clock.ts';
import { createLogger, type Logger } from '../../_shared/observability/logger.ts';
import { createExpoPushProvider, type PushMessage } from '../providers/expo-push.provider.ts';
import {
  type AlertSubscriptionRepository,
  createAlertSubscriptionRepository,
} from '../repositories/alert-subscription.repository.ts';
import {
  createPushTokenRepository,
  type PushTokenRepository,
} from '../repositories/push-token.repository.ts';
import {
  createWeatherCacheRepository,
  type WeatherCacheRepository,
} from '../repositories/weather-cache.repository.ts';
import {
  type ApiaryAlert,
  composeMessage,
  evaluateApiary,
  type SkipReason,
} from './alert-evaluator.service.ts';
import {
  createPushSenderService,
  type PushSenderService,
  type SendSummary,
} from './push-sender.service.ts';

/** `POST /weather-alerts/run` yanıtı: kişisel veri içermeyen sayılar. */
export interface RunSummary extends SendSummary {
  apiaries: number;
  /** Önbellekte kaydı olmayan arılık sayısı. */
  noForecast: number;
  skipped: Record<SkipReason, number>;
  alerts: number;
  usersAlerted: number;
}

export interface AlertRunService {
  run(): Promise<RunSummary>;
}

/**
 * Önbellek ızgara anahtarı; `weather-forecast/services/forecast-cache.service.ts` içindeki
 * `toGridPoint` ile birebir aynı olmalıdır (fonksiyonlar birbirinden import edemez).
 */
export function gridKey(latitude: number, longitude: number): string {
  const round = (d: number) => {
    const r = Math.round(d * 10) / 10;
    return r === 0 ? 0 : r;
  };
  return `${round(latitude).toFixed(1)},${round(longitude).toFixed(1)}`;
}

/** Bir çalışma: arılıklar → önbellekteki tahmin → yarının uyarıları → kullanıcı başına bir push. */
export function createAlertRunService(deps: {
  subscriptions: AlertSubscriptionRepository;
  cache: WeatherCacheRepository;
  tokens: PushTokenRepository;
  sender: PushSenderService;
  clock: Clock;
  logger: Logger;
}): AlertRunService {
  return {
    async run() {
      const now = deps.clock.now();
      const apiaries = await deps.subscriptions.listAll();
      const forecasts = await deps.cache.findLatest(
        apiaries.map((a) => gridKey(a.latitude, a.longitude)),
      );

      const skipped: Record<SkipReason, number> = { stale: 0, invalid: 0, no_tomorrow: 0 };
      let noForecast = 0;
      let alertCount = 0;
      const byUser = new Map<string, ApiaryAlert[]>();
      for (const apiary of apiaries) {
        const cached = forecasts.get(gridKey(apiary.latitude, apiary.longitude));
        if (!cached) {
          noForecast += 1;
          continue;
        }
        const result = evaluateApiary(
          { ...apiary, payload: cached.payload, fetchedAt: cached.fetchedAt },
          now,
        );
        if (result.kind === 'skipped') {
          skipped[result.reason] += 1;
          continue;
        }
        if (result.alerts.length === 0) continue;
        alertCount += result.alerts.length;
        byUser.set(apiary.userId, [...(byUser.get(apiary.userId) ?? []), ...result.alerts]);
      }

      const tokens = byUser.size > 0 ? await deps.tokens.listForUsers([...byUser.keys()]) : [];
      const messages: PushMessage[] = [];
      const alertedUsers = new Set<string>();
      for (const { token, userId } of tokens) {
        const alerts = byUser.get(userId);
        const text = alerts ? composeMessage(alerts) : null;
        if (!alerts || !text) continue;
        alertedUsers.add(userId);
        messages.push({
          to: token,
          ...text,
          sound: 'default',
          data: { kind: 'weather-alert', date: alerts[0]?.date },
        });
      }

      const sent = await deps.sender.send(messages);
      const summary: RunSummary = {
        apiaries: apiaries.length,
        noForecast,
        skipped,
        alerts: alertCount,
        usersAlerted: alertedUsers.size,
        ...sent,
      };
      deps.logger.info('weather_alerts_run', { ...summary });
      return summary;
    },
  };
}

/**
 * Gerçek bağımlılıklarla kurulan servis (route bunu kullanır). Ölü belirteçler silinir
 * (Eymen 2026-12-25'te onayladı; docs/SECURITY.md §2).
 */
export function createDefaultAlertRunService(): AlertRunService {
  const logger = createLogger({ function: 'weather-alerts', route: 'POST /weather-alerts/run' });
  const tokens = createPushTokenRepository();
  return createAlertRunService({
    subscriptions: createAlertSubscriptionRepository(),
    cache: createWeatherCacheRepository(),
    tokens,
    sender: createPushSenderService({
      provider: createExpoPushProvider(),
      tokens,
      logger,
      pruneDeadTokens: true,
    }),
    clock: systemClock,
    logger,
  });
}
