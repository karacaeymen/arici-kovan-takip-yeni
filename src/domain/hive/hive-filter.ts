import type { Hive, HiveStatus } from '../entities/hive';

// Kovan listesi filtresi (TODO.md T2.4): arama metni, durum ve arılık. Saf fonksiyonlar.

/** Durum filtresi: tek durum ya da hepsi. */
export type HiveStatusFilter = HiveStatus | 'all';

export interface HiveFilter {
  /** Numara ya da ad. Rakamsa numaranın başıyla da eşleşir ("1" → 1, 12, 105). */
  query: string;
  status: HiveStatusFilter;
  /** Yalnızca bu arılığın kovanları; `null` ise işletmenin tüm kovanları. */
  apiaryId: string | null;
}

/** Varsayılan: yaşayan (aktif) kovanlar; ölmüş ya da satılmışlar ayrı seçilir. */
export const DEFAULT_HIVE_FILTER: HiveFilter = { query: '', status: 'active', apiaryId: null };

export const HIVE_STATUS_FILTERS: readonly HiveStatusFilter[] = [
  'active',
  'all',
  'dead',
  'sold',
  'merged',
];

type FilterableHive = Pick<Hive, 'number' | 'name' | 'status' | 'apiaryId'>;

const normalize = (text: string) => text.trim().toLocaleLowerCase('tr');

/** Arama metni kovana uyuyor mu? Boş metin her kovana uyar. */
export function matchesHiveQuery(hive: Pick<Hive, 'number' | 'name'>, query: string): boolean {
  const needle = normalize(query.replace(/^(no\.?|#)\s*/i, ''));
  if (needle === '') return true;
  if (/^\d+$/.test(needle) && String(hive.number).startsWith(String(Number(needle)))) return true;
  return hive.name !== null && normalize(hive.name).includes(needle);
}

/** Filtreye uyan kovanlar; sıra korunur (repository numaraya göre verir). */
export function filterHives<T extends FilterableHive>(
  hives: readonly T[],
  filter: HiveFilter,
): T[] {
  return hives.filter(
    (hive) =>
      (filter.apiaryId === null || hive.apiaryId === filter.apiaryId) &&
      (filter.status === 'all' || hive.status === filter.status) &&
      matchesHiveQuery(hive, filter.query),
  );
}

/** Durum başına kovan sayısı (filtre çiplerinde gösterilir); `all` hepsidir. */
export function countHivesByStatus(
  hives: readonly Pick<Hive, 'status'>[],
): Record<HiveStatusFilter, number> {
  const counts: Record<HiveStatusFilter, number> = {
    all: hives.length,
    active: 0,
    dead: 0,
    sold: 0,
    merged: 0,
  };
  for (const hive of hives) counts[hive.status] += 1;
  return counts;
}
