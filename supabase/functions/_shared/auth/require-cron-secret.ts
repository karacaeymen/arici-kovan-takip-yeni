import type { Context } from 'hono';

import { getConfig } from '../config.ts';
import { AppError, unauthorized } from '../http/errors.ts';

/** Gizli anahtarın taşındığı başlık. pg_cron işi (`private.invoke_*`) bu başlıkla çağırır. */
export const CRON_SECRET_HEADER = 'x-cron-secret';

/** Bundan kısa anahtar yapılandırılmamış sayılır. */
export const MIN_CRON_SECRET_LENGTH = 32;

/**
 * İsteğin zamanlanmış işten geldiğini doğrular: `x-cron-secret` başlığı `CRON_SECRET` ile aynı
 * olmalıdır. Anahtar yoksa ya da çok kısaysa uç kapalıdır (503); başlık yanlışsa 401.
 * Karşılaştırma sabit sürelidir.
 */
export function requireCronSecret(c: Context, secret: string | undefined): void {
  if (!secret || secret.length < MIN_CRON_SECRET_LENGTH) {
    throw new AppError('cron_not_configured', 503, 'Zamanlanmış iş yapılandırılmamış.');
  }
  const given = c.req.header(CRON_SECRET_HEADER) ?? '';
  if (!constantTimeEqual(given, secret)) throw unauthorized('Geçersiz cron anahtarı.');
}

/** Yapılandırmadaki anahtar (`CRON_SECRET`); route bunu varsayılan olarak kullanır. */
export const configuredCronSecret = (): string | undefined => getConfig().CRON_SECRET;

function constantTimeEqual(a: string, b: string): boolean {
  const left = new TextEncoder().encode(a);
  const right = new TextEncoder().encode(b);
  let diff = left.length ^ right.length;
  for (let i = 0; i < right.length; i++) diff |= (left[i] ?? 0) ^ (right[i] ?? 0);
  return diff === 0;
}
