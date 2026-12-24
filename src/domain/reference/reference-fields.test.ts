import {
  isMonthInRanges,
  isVerified,
  monthsBetween,
  monthsOfRanges,
  referenceCodeSchema,
  sourcesSchema,
} from './reference-fields';

describe('referenceCodeSchema', () => {
  it('küçük harfli ASCII snake_case kodu kabul eder', () => {
    for (const code of ['ege', 'karadeniz_dogu', 'polyvar_yellow', 'kestane_2']) {
      expect(referenceCodeSchema.safeParse(code).success).toBe(true);
    }
  });

  it('büyük harf, Türkçe karakter, boşluk ve kenardaki alt çizgiyi reddeder', () => {
    for (const code of [
      'Ege',
      'iç_anadolu',
      'ic anadolu',
      '_ege',
      'ege_',
      'ege__kiyi',
      '2ege',
      '',
    ]) {
      expect(referenceCodeSchema.safeParse(code).success).toBe(false);
    }
  });
});

describe('sourcesSchema', () => {
  it('kaynakların kısa adlarını kabul eder, boş listeyi ve biçimsiz adı reddeder', () => {
    expect(sourcesSchema.safeParse(['HBS-2026', 'SIRALI', 'HBS-UOO-BAYVAROL']).success).toBe(true);
    expect(sourcesSchema.safeParse([]).success).toBe(false);
    expect(sourcesSchema.safeParse(['sirali']).success).toBe(false);
  });
});

describe('isVerified', () => {
  it('yalnızca birincil kaynakta doğrulanan öğe doğrulanmıştır', () => {
    expect(isVerified({ reviewStatus: 'verified' })).toBe(true);
    expect(isVerified({ reviewStatus: 'secondary' })).toBe(false);
    expect(isVerified({ reviewStatus: 'expert_review_required' })).toBe(false);
  });
});

describe('monthsBetween', () => {
  it('iki ucu dahil ayları verir', () => {
    expect(monthsBetween(6, 8)).toEqual([6, 7, 8]);
    expect(monthsBetween(7, 7)).toEqual([7]);
  });

  it('yıl sonunu aşar', () => {
    expect(monthsBetween(11, 2)).toEqual([11, 12, 1, 2]);
    expect(monthsBetween(12, 1)).toEqual([12, 1]);
  });
});

describe('monthsOfRanges / isMonthInRanges', () => {
  const ranges = [
    { from: 6, to: 7 },
    { from: 7, to: 9 },
    { from: 12, to: 1 },
  ];

  it('aralıkların aylarını tekrarsız ve sıralı verir', () => {
    expect(monthsOfRanges(ranges)).toEqual([1, 6, 7, 8, 9, 12]);
    expect(monthsOfRanges([])).toEqual([]);
  });

  it('ayın aralıklardan birinde olup olmadığını söyler', () => {
    expect(isMonthInRanges(8, ranges)).toBe(true);
    expect(isMonthInRanges(1, ranges)).toBe(true);
    expect(isMonthInRanges(3, ranges)).toBe(false);
    expect(isMonthInRanges(3, [])).toBe(false);
  });
});
