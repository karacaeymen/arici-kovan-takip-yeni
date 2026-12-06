import {
  countHivesByStatus,
  DEFAULT_HIVE_FILTER,
  filterHives,
  type HiveFilter,
  matchesHiveQuery,
} from './hive-filter';

const hive = (
  number: number,
  name: string | null = null,
  status: 'active' | 'dead' | 'sold' | 'merged' = 'active',
  apiaryId = 'a1',
) => ({ number, name, status, apiaryId });

const HIVES = [
  hive(1, 'Ana kovan'),
  hive(2, null, 'dead'),
  hive(12, 'İğdeli'),
  hive(105, null, 'active', 'a2'),
  hive(21, 'Sarı', 'sold', 'a2'),
];

const filter = (overrides: Partial<HiveFilter> = {}): HiveFilter => ({
  ...DEFAULT_HIVE_FILTER,
  ...overrides,
});

describe('matchesHiveQuery', () => {
  it('boş arama her kovana uyar', () => {
    expect(matchesHiveQuery(hive(3), '  ')).toBe(true);
  });

  it('rakamlar numaranın başıyla eşleşir; baştaki sıfır ve "No." yok sayılır', () => {
    expect(matchesHiveQuery(hive(12), '1')).toBe(true);
    expect(matchesHiveQuery(hive(12), '012')).toBe(true);
    expect(matchesHiveQuery(hive(12), 'No. 12')).toBe(true);
    expect(matchesHiveQuery(hive(12), '#12')).toBe(true);
    expect(matchesHiveQuery(hive(12), '2')).toBe(false);
  });

  it('adın içinde Türkçe büyük-küçük harf duyarsız arar', () => {
    expect(matchesHiveQuery(hive(12, 'İğdeli'), 'iğde')).toBe(true);
    expect(matchesHiveQuery(hive(1, 'IRMAK'), 'ırmak')).toBe(true);
    expect(matchesHiveQuery(hive(1, null), 'ana')).toBe(false);
  });

  it('rakam içeren ad da aranabilir', () => {
    expect(matchesHiveQuery(hive(7, 'Oğul 2025'), '2025')).toBe(true);
  });
});

describe('filterHives', () => {
  it('varsayılan filtre yalnızca aktif kovanları sırayı koruyarak verir', () => {
    expect(filterHives(HIVES, filter()).map((h) => h.number)).toEqual([1, 12, 105]);
  });

  it('durum, arılık ve aramayı birlikte uygular', () => {
    expect(filterHives(HIVES, filter({ status: 'all' })).map((h) => h.number)).toEqual([
      1, 2, 12, 105, 21,
    ]);
    expect(
      filterHives(HIVES, filter({ status: 'all', apiaryId: 'a2' })).map((h) => h.number),
    ).toEqual([105, 21]);
    expect(filterHives(HIVES, filter({ query: '1' })).map((h) => h.number)).toEqual([1, 12, 105]);
    expect(filterHives(HIVES, filter({ status: 'dead' })).map((h) => h.number)).toEqual([2]);
  });
});

describe('countHivesByStatus', () => {
  it('durum başına ve toplam sayar', () => {
    expect(countHivesByStatus(HIVES)).toEqual({ all: 5, active: 3, dead: 1, sold: 1, merged: 0 });
  });
});
