import {
  BULK_HIVE_MAX,
  HIVE_NUMBER_MAX,
  nextHiveNumber,
  parseHiveNumber,
  planHiveRange,
} from './hive-numbering';

describe('parseHiveNumber', () => {
  it('boşlukları kırpıp numarayı çözer', () => {
    expect(parseHiveNumber(' 12 ')).toEqual({ ok: true, number: 12 });
    expect(parseHiveNumber('007')).toEqual({ ok: true, number: 7 });
  });

  it.each([
    ['', 'required'],
    ['   ', 'required'],
    ['12a', 'invalid'],
    ['-3', 'invalid'],
    ['1.5', 'invalid'],
    ['0', 'out_of_range'],
    ['100000', 'out_of_range'],
  ])('"%s" → %s', (text, error) => {
    expect(parseHiveNumber(text)).toEqual({ ok: false, error });
  });

  it('kullanılmış numarayı reddeder', () => {
    expect(parseHiveNumber('4', new Set([4]))).toEqual({ ok: false, error: 'taken' });
  });
});

describe('nextHiveNumber', () => {
  it('ilk kovan 1 numaradır', () => {
    expect(nextHiveNumber([])).toBe(1);
  });

  it('en büyük numaradan bir fazlasını önerir (aradaki boşlukları doldurmaz)', () => {
    expect(nextHiveNumber([1, 2, 7])).toBe(8);
  });

  it('sınıra ulaşılmışsa en küçük boş numarayı önerir', () => {
    expect(nextHiveNumber([1, 2, HIVE_NUMBER_MAX])).toBe(3);
  });

  it('hiç boş numara yoksa null', () => {
    const all = Array.from({ length: HIVE_NUMBER_MAX }, (_, i) => i + 1);
    expect(nextHiveNumber(all)).toBeNull();
  });
});

describe('planHiveRange', () => {
  it('sınırlar dahil numaraları sırayla verir', () => {
    expect(planHiveRange('3', '6')).toEqual({ ok: true, numbers: [3, 4, 5, 6] });
    expect(planHiveRange('9', '9')).toEqual({ ok: true, numbers: [9] });
  });

  it('her iki alanın hatasını ayrı ayrı bildirir', () => {
    expect(planHiveRange('', 'x')).toEqual({
      ok: false,
      errors: { from: 'required', to: 'invalid' },
    });
  });

  it('bitiş başlangıçtan küçükse sıra hatası', () => {
    expect(planHiveRange('10', '2')).toEqual({ ok: false, errors: { range: 'order' } });
  });

  it(`en fazla ${BULK_HIVE_MAX} kovan`, () => {
    expect(planHiveRange('1', String(BULK_HIVE_MAX))).toMatchObject({ ok: true });
    expect(planHiveRange('1', String(BULK_HIVE_MAX + 1))).toEqual({
      ok: false,
      errors: { range: 'too_many' },
    });
  });

  it('aralıkta kullanılan numara varsa hiçbirini vermez, kullanılanları söyler', () => {
    expect(planHiveRange('1', '5', new Set([2, 4, 9]))).toEqual({
      ok: false,
      errors: { range: 'taken', taken: [2, 4] },
    });
  });
});
