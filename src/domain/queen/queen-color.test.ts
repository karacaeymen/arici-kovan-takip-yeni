import { queenColorForYear, queenMarkColor, queenYearLabel } from './queen-color';

describe('queenColorForYear', () => {
  it.each([
    [2021, 'white'],
    [2026, 'white'],
    [2022, 'yellow'],
    [2027, 'yellow'],
    [2023, 'red'],
    [2028, 'red'],
    [2024, 'green'],
    [2029, 'green'],
    [2025, 'blue'],
    [2030, 'blue'],
  ])('%i → %s (uluslararası renk sırası)', (year, color) => {
    expect(queenColorForYear(year)).toBe(color);
  });
});

describe('queenMarkColor', () => {
  it('işaretli ve yılı bilinen kraliçe yılın rengini alır', () => {
    expect(queenMarkColor({ birthYear: 2025, isMarked: true })).toBe('blue');
  });

  it('işaretsiz kraliçe renksizdir (yılı bilinse de)', () => {
    expect(queenMarkColor({ birthYear: 2025, isMarked: false })).toBeNull();
  });

  it('yılı bilinmeyen kraliçe renksizdir', () => {
    expect(queenMarkColor({ birthYear: null, isMarked: true })).toBeNull();
  });
});

describe('queenYearLabel', () => {
  it('yılın son iki hanesini verir', () => {
    expect(queenYearLabel(2025)).toBe('25');
    expect(queenYearLabel(2005)).toBe('05');
  });

  it('yıl bilinmiyorsa null', () => {
    expect(queenYearLabel(null)).toBeNull();
  });
});
