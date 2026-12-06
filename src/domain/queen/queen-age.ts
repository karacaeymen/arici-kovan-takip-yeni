import type { Clock } from '../../lib/clock';

// Kraliçe yaşı ve doğum yılı girişi (TODO.md T2.5). "Şu an" her zaman dışarıdan verilen
// `Clock`'tan okunur; testlerde yıl sabitlenir.

/** Domain şemasının kabul ettiği en eski doğum yılı (`queen.ts`). */
export const QUEEN_BIRTH_YEAR_MIN = 2000;

/** Saatin gösterdiği yıl (cihazın yerel saatine göre). */
export function currentYear(clock: Clock): number {
  return clock.now().getFullYear();
}

/**
 * Kraliçenin yaşı, yıl olarak: bu yıl doğduysa 0. Arıcılıkta yaş doğum yılından sayılır
 * (rengin de yıla bağlı olması bu yüzden). Yıl bilinmiyorsa `null`.
 */
export function queenAgeYears(birthYear: number | null, clock: Clock): number | null {
  if (birthYear === null) return null;
  return Math.max(0, currentYear(clock) - birthYear);
}

export type BirthYearError = 'invalid' | 'future' | 'too_old';

export type BirthYearResult =
  { ok: true; year: number | null } | { ok: false; error: BirthYearError };

/** Formdaki doğum yılı: boş bırakılabilir (bilinmiyor); dolu ise dört haneli, gelecekte olmayan yıl. */
export function parseBirthYear(text: string, clock: Clock): BirthYearResult {
  const value = text.trim();
  if (value === '') return { ok: true, year: null };
  if (!/^\d{4}$/.test(value)) return { ok: false, error: 'invalid' };
  const year = Number(value);
  if (year > currentYear(clock)) return { ok: false, error: 'future' };
  if (year < QUEEN_BIRTH_YEAR_MIN) return { ok: false, error: 'too_old' };
  return { ok: true, year };
}
