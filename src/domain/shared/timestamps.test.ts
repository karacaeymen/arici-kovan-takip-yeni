import {
  calendarDateOf,
  calendarDateSchema,
  compareCalendarDates,
  compareTimestamps,
  parseDisplayDate,
  timestampSchema,
} from './timestamps';

describe('timestampSchema', () => {
  it.each(['2026-10-29T10:00:00Z', '2026-10-29T10:00:00.123Z', '2026-10-29T13:00:00+03:00'])(
    'saat dilimli zamanı kabul eder: %p',
    (value) => {
      expect(timestampSchema.safeParse(value).success).toBe(true);
    },
  );

  it.each(['2026-10-29', '2026-10-29T10:00:00', 'dün', ''])(
    'geçersiz zamanı reddeder: %p',
    (value) => {
      expect(timestampSchema.safeParse(value).success).toBe(false);
    },
  );
});

describe('calendarDateSchema', () => {
  it('YYYY-MM-DD kabul eder', () => {
    expect(calendarDateSchema.safeParse('2026-02-28').success).toBe(true);
  });

  it.each(['2026-02-30', '29.10.2026', '2026-10-29T10:00:00Z'])(
    'geçersiz tarihi reddeder: %p',
    (value) => {
      expect(calendarDateSchema.safeParse(value).success).toBe(false);
    },
  );
});

describe('compareTimestamps', () => {
  it('farklı saat dilimlerindeki aynı anı eşit sayar', () => {
    expect(compareTimestamps('2026-10-29T13:00:00+03:00', '2026-10-29T10:00:00Z')).toBe(0);
  });

  it('sırayı doğru verir', () => {
    expect(compareTimestamps('2026-10-29T09:00:00Z', '2026-10-29T10:00:00Z')).toBeLessThan(0);
    expect(compareTimestamps('2026-10-29T11:00:00Z', '2026-10-29T10:00:00Z')).toBeGreaterThan(0);
  });
});

describe('compareCalendarDates', () => {
  it('sırayı doğru verir', () => {
    expect(compareCalendarDates('2026-01-09', '2026-01-10')).toBe(-1);
    expect(compareCalendarDates('2026-01-10', '2026-01-10')).toBe(0);
    expect(compareCalendarDates('2026-02-01', '2026-01-31')).toBe(1);
  });
});

describe('calendarDateOf', () => {
  it('anın yerel takvim gününü YYYY-MM-DD olarak verir', () => {
    expect(calendarDateOf(new Date(2026, 4, 3, 12))).toBe('2026-05-03');
    expect(calendarDateOf(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
  });
});

describe('parseDisplayDate', () => {
  it.each([
    ['12.05.2025', '2025-05-12'],
    [' 3.7.2026 ', '2026-07-03'],
    ['01/02/2026', '2026-02-01'],
    ['29.02.2024', '2024-02-29'],
  ])('"%s" → %s', (text, date) => {
    expect(parseDisplayDate(text)).toBe(date);
  });

  it.each(['', '2025-05-12', '12.05.25', '31.02.2026', '29.02.2026', '00.01.2026', '12.13.2026'])(
    'tanınmayan ya da var olmayan tarih: %p',
    (text) => {
      expect(parseDisplayDate(text)).toBeNull();
    },
  );
});
