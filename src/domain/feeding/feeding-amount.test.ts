import { defaultFeedUnit, feedingTotal, parseFeedAmount } from './feeding-amount';

describe('parseFeedAmount', () => {
  it('virgüllü ve noktalı ondalığı kabul eder', () => {
    expect(parseFeedAmount('1,5')).toEqual({ ok: true, amount: 1.5 });
    expect(parseFeedAmount(' 2.25 ')).toEqual({ ok: true, amount: 2.25 });
    expect(parseFeedAmount('1000')).toEqual({ ok: true, amount: 1000 });
  });

  it('boş metni eksik, hatalı ve sınır dışını geçersiz sayar', () => {
    expect(parseFeedAmount('  ')).toEqual({ ok: false, error: 'required' });
    for (const text of ['abc', '1,555', '-1', '0', '0,0', '1001', '1,5 L', '1.000,5']) {
      expect(parseFeedAmount(text)).toEqual({ ok: false, error: 'invalid' });
    }
  });
});

describe('defaultFeedUnit', () => {
  it('şurupta litre, katı besinlerde kilo önerir', () => {
    expect(defaultFeedUnit('sugar_syrup')).toBe('l');
    expect(defaultFeedUnit('fondant')).toBe('kg');
    expect(defaultFeedUnit('pollen_patty')).toBe('kg');
    expect(defaultFeedUnit('honey')).toBe('kg');
    expect(defaultFeedUnit('other')).toBe('kg');
  });
});

describe('feedingTotal', () => {
  it('kovan sayısıyla çarpar ve iki ondalığa yuvarlar', () => {
    expect(feedingTotal(12, 1.5)).toBe(18);
    expect(feedingTotal(3, 0.1)).toBe(0.3);
    expect(feedingTotal(1, 2.25)).toBe(2.25);
  });
});
