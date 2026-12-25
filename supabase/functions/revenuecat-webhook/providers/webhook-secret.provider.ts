import { getConfig } from '../../_shared/config.ts';

/**
 * RevenueCat panelinde webhook için tanımlanan `Authorization` değeri. Yalnızca Supabase gizli
 * değerlerinde durur (`REVENUECAT_WEBHOOK_AUTH`); tanımlı değilse `undefined`.
 */
export function getWebhookAuthorization(): string | undefined {
  return getConfig().REVENUECAT_WEBHOOK_AUTH;
}
