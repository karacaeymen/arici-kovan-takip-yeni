import { idSchema } from '../shared/ids';

// Kovan QR etiketinin içeriği (TODO.md T2.7) ve okunan QR'ın çözümü (T2.8). Saf fonksiyonlar.
// Etikete her zaman mağaza sürümünün şeması yazılır: dev ya da test sürümüyle basılan etiket de
// kalıcıdır. Okurken üç sürümün şeması da kabul edilir. Biçim: `aricikovantakip://hive/<kimlik>`.

export const QR_SCHEME = 'aricikovantakip';
const ACCEPTED_SCHEMES = [QR_SCHEME, `${QR_SCHEME}-dev`, `${QR_SCHEME}-preview`];

/** Kovan etiketine basılacak QR içeriği (deep link). */
export function hiveQrPayload(hiveId: string): string {
  return `${QR_SCHEME}://hive/${idSchema.parse(hiveId)}`;
}

/** Okunan QR'ın anlamı; uygulamaya ait değilse `unknown`. */
export type QrTarget = { kind: 'hive'; hiveId: string } | { kind: 'unknown' };

export function parseQrPayload(text: string): QrTarget {
  const match = /^([a-z-]+):\/\/hive\/([^/?#\s]+)\/?$/i.exec(text.trim());
  if (!match) return { kind: 'unknown' };
  const [, scheme = '', id = ''] = match;
  if (!ACCEPTED_SCHEMES.includes(scheme.toLowerCase())) return { kind: 'unknown' };
  const parsed = idSchema.safeParse(id.toLowerCase());
  return parsed.success ? { kind: 'hive', hiveId: parsed.data } : { kind: 'unknown' };
}
