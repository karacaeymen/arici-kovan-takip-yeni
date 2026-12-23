import { addCalendarDays, isInWithdrawal, withdrawalEndsOn } from './withdrawal-period';

describe('addCalendarDays', () => {
  it('ay, yıl ve artık yıl sınırlarını geçer', () => {
    expect(addCalendarDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addCalendarDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addCalendarDays('2027-02-28', 1)).toBe('2027-03-01');
    expect(addCalendarDays('2026-06-01', 0)).toBe('2026-06-01');
    expect(addCalendarDays('2026-01-01', 365)).toBe('2027-01-01');
  });
});

describe('withdrawalEndsOn', () => {
  it('bitiş gününden sayar', () => {
    expect(
      withdrawalEndsOn({ startedOn: '2026-09-01', endedOn: '2026-10-13', withdrawalDays: 30 }),
    ).toBe('2026-11-12');
  });

  it('uygulama bitmediyse başlangıç gününden sayar', () => {
    expect(withdrawalEndsOn({ startedOn: '2026-09-01', endedOn: null, withdrawalDays: 30 })).toBe(
      '2026-10-01',
    );
  });

  it('arınma süresi 0 ise arınma yoktur', () => {
    expect(
      withdrawalEndsOn({ startedOn: '2026-09-01', endedOn: '2026-10-13', withdrawalDays: 0 }),
    ).toBeNull();
  });
});

describe('isInWithdrawal', () => {
  const treatment = { startedOn: '2026-09-01', endedOn: '2026-09-10', withdrawalDays: 5 };

  it('başlangıçtan arınmanın son gününe kadar (dahil) arınmadadır', () => {
    expect(isInWithdrawal(treatment, '2026-08-31')).toBe(false);
    expect(isInWithdrawal(treatment, '2026-09-01')).toBe(true);
    expect(isInWithdrawal(treatment, '2026-09-15')).toBe(true);
    expect(isInWithdrawal(treatment, '2026-09-16')).toBe(false);
  });

  it('arınma süresi 0 olan üründe hiç arınma yoktur', () => {
    expect(isInWithdrawal({ ...treatment, withdrawalDays: 0 }, '2026-09-05')).toBe(false);
  });
});
