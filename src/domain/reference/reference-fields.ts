import { z } from 'zod';

// Referans içeriğin (TODO.md T4.1–T4.2) tablolar arasında ortak alanları: kod, inceleme durumu,
// kaynaklar ve aylar. İçerik `docs/icerik/*.csv`'den derlenir; satırın `durum` ve `kaynak`
// sütunları burada `reviewStatus` ve `sources` olur. Saf şemalar ve yardımcılardır.

/** Referans öğesinin kodu: küçük harfli ASCII snake_case (ör. `karadeniz_dogu`). Değişmez. */
export const referenceCodeSchema = z
  .string()
  .max(50)
  .regex(/^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/, { error: 'Kod küçük harfli snake_case olmalı' });

/**
 * Satırın inceleme durumu (`docs/icerik/README.md` → "Durum değerleri"):
 * - `verified`: dolu hücreler birincil ya da resmî bir kaynakta okundu (`kaynakta_dogrulandi`),
 * - `secondary`: bilgi bir kopyadan alındı, asıl kaynakla karşılaştırılmalı (`ikincil_kaynak`),
 * - `expert_review_required`: değer türetildi ya da kaynaklar çelişiyor; uzman bakmadan
 *   yayına girmemeli (`uzman_onayi_gerekli`).
 */
export const reviewStatusSchema = z.enum(['verified', 'secondary', 'expert_review_required']);
export type ReviewStatus = z.infer<typeof reviewStatusSchema>;

/** Kaynakların kısa adları (`docs/icerik/README.md` → "Kaynaklar"; ör. `HBS-2026`, `SIRALI`). */
export const sourcesSchema = z
  .array(z.string().regex(/^[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*$/, { error: 'Geçersiz kaynak adı' }))
  .min(1);

/** İnceleme durumu `verified` olan öğe (ör. ilaç bilgisi yalnızca bu durumda doğrudan gösterilir). */
export function isVerified(item: { reviewStatus: ReviewStatus }): boolean {
  return item.reviewStatus === 'verified';
}

/** Ay: 1 (Ocak) – 12 (Aralık). */
export const monthSchema = z.int().min(1).max(12);
export type Month = z.infer<typeof monthSchema>;

/** Ay aralığı, iki uç dahil. `from > to` ise yıl sonunu aşar (ör. 11 → 2: Kasım–Şubat). */
export const monthRangeSchema = z.object({ from: monthSchema, to: monthSchema });
export type MonthRange = z.infer<typeof monthRangeSchema>;

/** Aralıktaki aylar sırasıyla: `{ from: 6, to: 8 }` → `[6, 7, 8]`; `{ from: 11, to: 2 }` → `[11, 12, 1, 2]`. */
export function monthsBetween(from: Month, to: Month): Month[] {
  const length = ((to - from + 12) % 12) + 1;
  return Array.from({ length }, (_, i) => ((from - 1 + i) % 12) + 1);
}

/** Aralıkların kapsadığı aylar, tekrarsız ve küçükten büyüğe. */
export function monthsOfRanges(ranges: readonly MonthRange[]): Month[] {
  const months = new Set(ranges.flatMap((range) => monthsBetween(range.from, range.to)));
  return [...months].sort((a, b) => a - b);
}

/** Ay, aralıklardan birinin içinde mi. */
export function isMonthInRanges(month: Month, ranges: readonly MonthRange[]): boolean {
  return ranges.some((range) => monthsBetween(range.from, range.to).includes(month));
}
