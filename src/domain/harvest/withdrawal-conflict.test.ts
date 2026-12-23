import {
  addCalendarDays,
  findWithdrawalConflicts,
  type WithdrawalTreatment,
  withdrawalSafeDate,
} from './withdrawal-conflict';

const treatment = (overrides: Partial<WithdrawalTreatment> = {}): WithdrawalTreatment => ({
  startedOn: '2026-08-01',
  endedOn: '2026-08-10',
  withdrawalDays: 14,
  ...overrides,
});

describe('addCalendarDays', () => {
  it('ay, yıl ve artık yıl sınırlarını aşar', () => {
    expect(addCalendarDays('2026-02-27', 2)).toBe('2026-03-01');
    expect(addCalendarDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addCalendarDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addCalendarDays('2026-08-10', 0)).toBe('2026-08-10');
  });
});

describe('withdrawalSafeDate', () => {
  it('son uygulama gününden arınma süresi kadar sonraki günün ertesidir', () => {
    expect(withdrawalSafeDate(treatment())).toBe('2026-08-25');
    expect(withdrawalSafeDate(treatment({ withdrawalDays: 0 }))).toBe('2026-08-11');
  });

  it('bitmemiş ilaçlamada bilinmez', () => {
    expect(withdrawalSafeDate(treatment({ endedOn: null }))).toBeNull();
  });
});

describe('findWithdrawalConflicts', () => {
  it.each([
    ['2026-07-31', false],
    ['2026-08-01', true],
    ['2026-08-10', true],
    ['2026-08-24', true],
    ['2026-08-25', false],
  ] as const)('%s günü sağımda çakışma: %s', (harvestedOn, conflicts) => {
    expect(findWithdrawalConflicts([treatment()], harvestedOn)).toHaveLength(conflicts ? 1 : 0);
  });

  it('arınma süresi 0 olan ilaçta yalnızca uygulama günleri çakışır', () => {
    const zero = treatment({ withdrawalDays: 0 });
    expect(findWithdrawalConflicts([zero], '2026-08-10')).toHaveLength(1);
    expect(findWithdrawalConflicts([zero], '2026-08-11')).toEqual([]);
  });

  it('süren ilaçlama başladığı günden itibaren çakışır; sağımdan sonra başlayan çakışmaz', () => {
    const ongoing = treatment({ endedOn: null });
    expect(findWithdrawalConflicts([ongoing], '2026-07-31')).toEqual([]);
    expect(findWithdrawalConflicts([ongoing], '2026-08-01')).toEqual([
      { treatment: ongoing, safeOn: null },
    ]);
    expect(findWithdrawalConflicts([ongoing], '2027-03-01')).toHaveLength(1);
  });

  it('çakışanları süren önce, sonra güvenli günü en geç olan önce verir', () => {
    const short = treatment({ withdrawalDays: 2 });
    const long = treatment({ withdrawalDays: 30 });
    const ongoing = treatment({ endedOn: null });
    const old = treatment({ startedOn: '2026-05-01', endedOn: '2026-05-10' });
    expect(findWithdrawalConflicts([short, old, long, ongoing], '2026-08-11')).toEqual([
      { treatment: ongoing, safeOn: null },
      { treatment: long, safeOn: '2026-09-10' },
      { treatment: short, safeOn: '2026-08-13' },
    ]);
  });
});
