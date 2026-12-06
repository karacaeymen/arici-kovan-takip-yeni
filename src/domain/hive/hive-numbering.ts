// Kovan numaraları (TODO.md T2.3). Numara işletme içinde kovanı tanıtır: aynı işletmede iki
// kovan aynı numarayı taşımaz. Saf fonksiyonlar; formdaki metin burada sayıya çevrilir.

export const HIVE_NUMBER_MIN = 1;
export const HIVE_NUMBER_MAX = 99_999;
/** Tek seferde toplu eklenebilecek en fazla kovan. */
export const BULK_HIVE_MAX = 100;

export type HiveNumberError = 'required' | 'invalid' | 'out_of_range' | 'taken';

export type HiveNumberResult = { ok: true; number: number } | { ok: false; error: HiveNumberError };

/** Formdaki numarayı çözer: yalnızca rakam, 1–99999. Kullanılmışsa `taken`. */
export function parseHiveNumber(
  text: string,
  used: ReadonlySet<number> = new Set(),
): HiveNumberResult {
  const trimmed = text.trim();
  if (trimmed === '') return { ok: false, error: 'required' };
  if (!/^\d+$/.test(trimmed)) return { ok: false, error: 'invalid' };
  const number = Number(trimmed);
  if (number < HIVE_NUMBER_MIN || number > HIVE_NUMBER_MAX) {
    return { ok: false, error: 'out_of_range' };
  }
  if (used.has(number)) return { ok: false, error: 'taken' };
  return { ok: true, number };
}

/**
 * Önerilen sıradaki numara: kullanılanların en büyüğünden bir fazlası. En büyük numara sınırdaysa
 * en küçük boş numara; hiç boş yoksa `null`.
 */
export function nextHiveNumber(used: Iterable<number>): number | null {
  const taken = new Set(used);
  const max = Math.max(0, ...taken);
  if (max < HIVE_NUMBER_MAX) return max + 1;
  for (let n = HIVE_NUMBER_MIN; n <= HIVE_NUMBER_MAX; n++) if (!taken.has(n)) return n;
  return null;
}

export type HiveRangeError = 'order' | 'too_many' | 'taken';

export interface HiveRangeErrors {
  from?: Exclude<HiveNumberError, 'taken'>;
  to?: Exclude<HiveNumberError, 'taken'>;
  range?: HiveRangeError;
  /** `range: 'taken'` ise aralıkta zaten kullanılan numaralar (küçükten büyüğe). */
  taken?: number[];
}

export type HiveRangeResult =
  { ok: true; numbers: number[] } | { ok: false; errors: HiveRangeErrors };

/**
 * Toplu ekleme aralığı ("1'den 20'ye"). Sınırlar dahildir; en fazla `BULK_HIVE_MAX` kovan.
 * Aralıktaki bir numara kullanılmışsa hiçbiri eklenmez ve kullanılanlar bildirilir.
 */
export function planHiveRange(
  fromText: string,
  toText: string,
  used: ReadonlySet<number> = new Set(),
): HiveRangeResult {
  const from = parseHiveNumber(fromText);
  const to = parseHiveNumber(toText);
  const errors: HiveRangeErrors = {};
  if (!from.ok) errors.from = from.error as HiveRangeErrors['from'];
  if (!to.ok) errors.to = to.error as HiveRangeErrors['to'];
  if (!from.ok || !to.ok) return { ok: false, errors };

  if (to.number < from.number) return { ok: false, errors: { range: 'order' } };
  const count = to.number - from.number + 1;
  if (count > BULK_HIVE_MAX) return { ok: false, errors: { range: 'too_many' } };

  const numbers = Array.from({ length: count }, (_, i) => from.number + i);
  const taken = numbers.filter((n) => used.has(n));
  if (taken.length > 0) return { ok: false, errors: { range: 'taken', taken } };
  return { ok: true, numbers };
}
