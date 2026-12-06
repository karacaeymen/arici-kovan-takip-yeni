import { elapsedSince, formatCalendarDate, formatDecimal } from './format';

describe('elapsedSince', () => {
  const now = new Date('2026-11-22T10:00:00Z');

  it.each([
    ['2026-11-22T09:59:30Z', { unit: 'justNow', value: 0 }],
    ['2026-11-22T10:05:00Z', { unit: 'justNow', value: 0 }],
    ['2026-11-22T09:55:00Z', { unit: 'minutes', value: 5 }],
    ['2026-11-22T09:00:01Z', { unit: 'minutes', value: 59 }],
    ['2026-11-22T08:00:00Z', { unit: 'hours', value: 2 }],
    ['2026-11-21T10:00:01Z', { unit: 'hours', value: 23 }],
    ['2026-11-19T10:00:00Z', { unit: 'days', value: 3 }],
    ['geçersiz', { unit: 'justNow', value: 0 }],
  ])('%s → %j', (from, expected) => {
    expect(elapsedSince(from, now)).toEqual(expected);
  });
});

describe('formatDecimal', () => {
  it('ondalık ayıracı virgüldür', () => {
    expect(formatDecimal(39.9334)).toBe('39,9334');
    expect(formatDecimal(-33)).toBe('-33');
  });
});

describe('formatCalendarDate', () => {
  it('takvim gününü GG.AA.YYYY yazar', () => {
    expect(formatCalendarDate('2025-05-12')).toBe('12.05.2025');
  });

  it('tanınmayan metni olduğu gibi döndürür', () => {
    expect(formatCalendarDate('dün')).toBe('dün');
  });
});
