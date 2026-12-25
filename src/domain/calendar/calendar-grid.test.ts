import {
  isInPeriod,
  monthWeeksOf,
  shiftDate,
  weekdayOf,
  weekOf,
  yearMonthsOf,
} from './calendar-grid';

describe('takvim günleri', () => {
  it('hafta pazartesi başlar; pazar aynı haftanın son günüdür', () => {
    const week = [21, 22, 23, 24, 25, 26, 27].map((day) => `2026-12-${day}`);
    expect(weekOf('2026-12-21')).toEqual(week);
    expect(weekOf('2026-12-25')).toEqual(week);
    expect(weekOf('2026-12-27')).toEqual(week);
    expect(week.map(weekdayOf)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('hafta yıl sonunu ve yaz saati geçişini aşar', () => {
    expect(weekOf('2027-01-01')).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
    ]);
    expect(weekOf('2027-03-28')[6]).toBe('2027-03-28');
    expect(shiftDate('day', '2027-03-28', 1)).toBe('2027-03-29');
  });

  it('ay ızgarası ayın bütün günlerini tam haftalarla örter', () => {
    const december = monthWeeksOf('2026-12-25');
    expect(december).toHaveLength(5);
    expect(december[0]?.[0]).toBe('2026-11-30');
    expect(december[4]?.[6]).toBe('2027-01-03');
    // 1 Şubat 2027 pazartesi, 28 gün: tam dört hafta.
    expect(monthWeeksOf('2027-02-15')).toHaveLength(4);
    // 1 Ağustos 2027 pazar: altı hafta; ayın 31'inden istendiğinde de aynı.
    expect(monthWeeksOf('2027-08-31')).toHaveLength(6);
    expect(monthWeeksOf('2027-08-31').flat()).toContain('2027-08-31');
  });

  it('yılın 12 ayı', () => {
    const months = yearMonthsOf('2026-12-25');
    expect(months).toHaveLength(12);
    expect([months[0], months[11]]).toEqual(['2026-01-01', '2026-12-01']);
  });

  it.each([
    ['day', '2026-12-31', 1, '2027-01-01'],
    ['week', '2027-01-01', -1, '2026-12-25'],
    ['month', '2026-12-25', 1, '2027-01-25'],
    ['month', '2027-01-15', -1, '2026-12-15'],
    ['month', '2027-01-31', 1, '2027-02-28'],
    ['year', '2028-02-29', 1, '2029-02-28'],
    ['year', '2026-12-25', -1, '2025-12-25'],
  ] as const)('%s: %s, %i → %s', (view, date, step, expected) => {
    expect(shiftDate(view, date, step)).toBe(expected);
  });

  it('günün dönemde olup olmadığı', () => {
    expect(isInPeriod('day', '2026-12-25', '2026-12-25')).toBe(true);
    expect(isInPeriod('day', '2026-12-25', '2026-12-26')).toBe(false);
    expect(isInPeriod('week', '2026-12-28', '2027-01-03')).toBe(true);
    expect(isInPeriod('month', '2026-12-31', '2027-01-01')).toBe(false);
    expect(isInPeriod('year', '2026-01-01', '2026-12-31')).toBe(true);
  });
});
