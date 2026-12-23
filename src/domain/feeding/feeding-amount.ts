import type { FeedType, FeedUnit } from '../entities/feeding';

// Besleme miktarı (TODO.md T3.4). Saf fonksiyonlar.
// Miktar kovan başınadır; arıcı Türkçe düzende virgülle yazar ("1,5"), nokta da kabul edilir.
// Şurup litreyle, katı besinler (kek, polen keki, bal) kiloyla verilir; arıcı birimi değiştirebilir.

/** Kovan başına en çok miktar (`feedingFields.amount` ile aynı). */
export const FEED_AMOUNT_MAX = 1000;

export type FeedAmountError = 'required' | 'invalid';

/** Besin tipine göre önerilen birim. */
export function defaultFeedUnit(feedType: FeedType): FeedUnit {
  return feedType === 'sugar_syrup' ? 'l' : 'kg';
}

/**
 * Yazılan miktarı sayıya çevirir: en çok iki ondalık, sıfırdan büyük ve sınırın altında.
 * Boş metin `required`, tanınmayan biçim ya da sınır dışı `invalid`.
 */
export function parseFeedAmount(
  text: string,
): { ok: true; amount: number } | { ok: false; error: FeedAmountError } {
  const trimmed = text.trim();
  if (trimmed === '') return { ok: false, error: 'required' };
  if (!/^\d{1,4}([.,]\d{1,2})?$/.test(trimmed)) return { ok: false, error: 'invalid' };
  const amount = Number(trimmed.replace(',', '.'));
  if (amount <= 0 || amount > FEED_AMOUNT_MAX) return { ok: false, error: 'invalid' };
  return { ok: true, amount };
}

/** Tüm kovanlara verilecek toplam; kayan nokta hatası iki ondalığa yuvarlanarak giderilir. */
export function feedingTotal(hiveCount: number, amountPerHive: number): number {
  return Math.round(hiveCount * amountPerHive * 100) / 100;
}
