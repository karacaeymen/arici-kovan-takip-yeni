import { varroaLevel, varroaRatePercent } from './varroa-rate';

describe('varroaRatePercent', () => {
  it('yüz arıdaki akarı bir ondalıkla hesaplar', () => {
    expect(varroaRatePercent(9, 300)).toBe(3);
    expect(varroaRatePercent(5, 300)).toBe(1.7);
    expect(varroaRatePercent(0, 300)).toBe(0);
  });

  it('örnek yoksa ya da geçersizse hesaplamaz', () => {
    expect(varroaRatePercent(null, 300)).toBeNull();
    expect(varroaRatePercent(4, null)).toBeNull();
    expect(varroaRatePercent(4, 0)).toBeNull();
    expect(varroaRatePercent(-1, 300)).toBeNull();
  });
});

describe('varroaLevel', () => {
  it.each([
    [0, 'low'],
    [1.9, 'low'],
    [2, 'moderate'],
    [2.9, 'moderate'],
    [3, 'high'],
    [12, 'high'],
  ] as const)('%%%s → %s', (rate, level) => {
    expect(varroaLevel(rate)).toBe(level);
  });
});
