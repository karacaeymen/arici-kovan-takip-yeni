// Varroa bulaşıklık oranı (TODO.md T3.1). Saf fonksiyonlar.
// Alkol yıkama ve pudra şekeri yönteminde oran = akar / örnekteki arı × 100 (yüz arıda akar).
// Yapışkan tablada örnek arı sayısı yoktur; oran hesaplanmaz, yalnızca sayım kaydedilir.
// Eşikler yaz dönemi için yaygın kullanılan değerlerdir: %2'nin altı düşük, %2–3 izlenmeli,
// %3 ve üstü yüksek (ilaçlama düşünülmeli). Mevsime göre eşik T4 kural motorunda ayarlanabilir.

export type VarroaLevel = 'low' | 'moderate' | 'high';

export const VARROA_MODERATE_PERCENT = 2;
export const VARROA_HIGH_PERCENT = 3;

/** Yüz arıda akar sayısı, bir ondalığa yuvarlanmış; hesaplanamıyorsa `null`. */
export function varroaRatePercent(miteCount: number | null, sampleSize: number | null) {
  if (miteCount === null || sampleSize === null || sampleSize <= 0 || miteCount < 0) return null;
  return Math.round((miteCount / sampleSize) * 1000) / 10;
}

export function varroaLevel(ratePercent: number): VarroaLevel {
  if (ratePercent >= VARROA_HIGH_PERCENT) return 'high';
  if (ratePercent >= VARROA_MODERATE_PERCENT) return 'moderate';
  return 'low';
}
