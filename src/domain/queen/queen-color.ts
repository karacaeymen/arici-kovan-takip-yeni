// Kraliçe işaret rengi (TODO.md T2.5). Uluslararası standart: doğum yılının son hanesi
// 1/6 beyaz, 2/7 sarı, 3/8 kırmızı, 4/9 yeşil, 5/0 mavi. Saf hesaptır; "bu yılın rengi" için
// yıl çağıran taraftan (Clock'tan) gelir.

export type QueenColor = 'white' | 'yellow' | 'red' | 'green' | 'blue';

/** Son haneye göre sıra: 0 → mavi, 1 → beyaz, … 4 → yeşil; 5–9 aynı sırayı tekrarlar. */
const COLOR_BY_DIGIT: readonly QueenColor[] = ['blue', 'white', 'yellow', 'red', 'green'];

/** Doğum yılının işaret rengi. */
export function queenColorForYear(year: number): QueenColor {
  const color = COLOR_BY_DIGIT[(((year % 5) + 5) % 5) as 0 | 1 | 2 | 3 | 4];
  if (color === undefined) throw new Error(`Yıl için renk bulunamadı: ${year}`);
  return color;
}

/**
 * Kraliçe diskinde gösterilecek renk: yalnızca işaretli ve doğum yılı bilinen kraliçe renklidir;
 * işaretsiz ya da yılı bilinmeyen kraliçe için `null` (kesik çizgili boş disk).
 */
export function queenMarkColor(queen: { birthYear: number | null; isMarked: boolean }) {
  if (!queen.isMarked || queen.birthYear === null) return null;
  return queenColorForYear(queen.birthYear);
}

/** Diskteki kısa yıl: 2025 → "25"; bilinmiyorsa `null`. */
export function queenYearLabel(birthYear: number | null): string | null {
  return birthYear === null ? null : String(birthYear % 100).padStart(2, '0');
}
