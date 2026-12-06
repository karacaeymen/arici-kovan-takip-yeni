import { createFixedClock } from '../../lib/clock';

import { currentYear, parseBirthYear, QUEEN_BIRTH_YEAR_MIN, queenAgeYears } from './queen-age';

// Yıl ortasında bir an: hangi saat diliminde çalışılırsa çalışılsın yıl 2026'dır.
const clock = createFixedClock('2026-06-15T12:00:00Z');

describe('currentYear', () => {
  it('saatin gösterdiği yılı verir; saat ilerleyince değişir', () => {
    const moving = createFixedClock('2026-06-15T12:00:00Z');
    expect(currentYear(moving)).toBe(2026);
    moving.set('2027-06-15T12:00:00Z');
    expect(currentYear(moving)).toBe(2027);
  });
});

describe('queenAgeYears', () => {
  it.each([
    [2026, 0],
    [2025, 1],
    [2022, 4],
  ])('%i doğumlu kraliçe 2026 yılında %i yaşındadır', (birthYear, age) => {
    expect(queenAgeYears(birthYear, clock)).toBe(age);
  });

  it('yıl bilinmiyorsa null', () => {
    expect(queenAgeYears(null, clock)).toBeNull();
  });

  it('saatten sonraki bir yıl (cihaz saati geri) eksi yaş vermez', () => {
    expect(queenAgeYears(2027, clock)).toBe(0);
  });
});

describe('parseBirthYear', () => {
  it('boş bırakılan yıl "bilinmiyor" sayılır', () => {
    expect(parseBirthYear('  ', clock)).toEqual({ ok: true, year: null });
  });

  it('boşlukları kırpıp dört haneli yılı çözer', () => {
    expect(parseBirthYear(' 2025 ', clock)).toEqual({ ok: true, year: 2025 });
    expect(parseBirthYear('2026', clock)).toEqual({ ok: true, year: 2026 });
  });

  it.each([
    ['25', 'invalid'],
    ['20a5', 'invalid'],
    ['2025.0', 'invalid'],
    ['2027', 'future'],
    ['1999', 'too_old'],
  ])('"%s" → %s', (text, error) => {
    expect(parseBirthYear(text, clock)).toEqual({ ok: false, error });
  });

  it('en eski kabul edilen yıl domain şemasıyla aynıdır', () => {
    expect(parseBirthYear(String(QUEEN_BIRTH_YEAR_MIN), clock)).toEqual({
      ok: true,
      year: QUEEN_BIRTH_YEAR_MIN,
    });
  });
});
