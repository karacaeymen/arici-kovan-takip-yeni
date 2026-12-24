import { climateProfile } from '../../test-utils/rule-fixtures';

import {
  daysBetween,
  isWithinLead,
  laterOf,
  LEAD_DAYS,
  monthEnd,
  monthStart,
  rangeWindow,
  seasonCalendar,
  shiftMonth,
  upcomingWindow,
} from './season';

const profile = (data: Parameters<typeof climateProfile>[0] = {}) => climateProfile(data).data;

describe('seasonCalendar', () => {
  it('profildeki ayları olduğu gibi kullanır', () => {
    expect(seasonCalendar(profile())).toEqual({
      criticalSpringMonths: [{ from: 1, to: 2 }],
      seasonStartMonth: 3,
      mainFlowMonths: [{ from: 6, to: 7 }],
      autumnCareStartMonth: 9,
      winteringStartMonth: 11,
      activeMonths: [3, 4, 5, 6, 7, 8, 9, 10],
      fromProfile: true,
    });
  });

  it('profil yoksa ülke geneli değerleri kullanır; ana akım boş kalır', () => {
    expect(seasonCalendar(null)).toEqual({
      criticalSpringMonths: [{ from: 1, to: 3 }],
      seasonStartMonth: 4,
      mainFlowMonths: [],
      autumnCareStartMonth: 9,
      winteringStartMonth: 11,
      activeMonths: [4, 5, 6, 7, 8, 9, 10],
      fromProfile: false,
    });
  });

  it('boş ayları profilin diğer aylarından türetir', () => {
    const calendar = seasonCalendar(
      profile({
        criticalSpringMonths: [],
        firstInspectionMonth: null,
        mainFlowMonths: [{ from: 8, to: 11 }],
        autumnCareStartMonth: null,
        winteringStartMonth: null,
      }),
    );
    expect(calendar).toMatchObject({
      criticalSpringMonths: [{ from: 1, to: 3 }],
      seasonStartMonth: 4,
      autumnCareStartMonth: 12,
      winteringStartMonth: 2,
      activeMonths: [4, 5, 6, 7, 8, 9, 10, 11, 12, 1],
      fromProfile: true,
    });
    expect(
      seasonCalendar(profile({ mainFlowMonths: [], autumnCareStartMonth: null })),
    ).toMatchObject({ autumnCareStartMonth: 9, winteringStartMonth: 11 });
  });
});

describe('tarih yardımcıları', () => {
  it('ayı kaydırır', () => {
    expect(shiftMonth(12, 1)).toBe(1);
    expect(shiftMonth(1, -1)).toBe(12);
    expect(shiftMonth(3, 14)).toBe(5);
  });

  it('ayın ilk ve son günü', () => {
    expect(monthStart(2027, 3)).toBe('2027-03-01');
    expect(monthEnd(2027, 2)).toBe('2027-02-28');
    expect(monthEnd(2028, 2)).toBe('2028-02-29');
    expect(monthEnd(2027, 12)).toBe('2027-12-31');
  });

  it('iki gün arası', () => {
    expect(daysBetween('2027-02-25', '2027-03-01')).toBe(4);
    expect(daysBetween('2027-03-01', '2027-02-25')).toBe(-4);
    expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2);
  });

  it('aralık penceresi; yıl sonunu aşan aralık ertesi yıl biter', () => {
    expect(rangeWindow(2027, { from: 6, to: 7 })).toEqual({
      dueOn: '2027-06-01',
      windowEndsOn: '2027-07-31',
    });
    expect(rangeWindow(2027, { from: 11, to: 2 })).toEqual({
      dueOn: '2027-11-01',
      windowEndsOn: '2028-02-29',
    });
  });

  it('sıradaki pencere: bu yılki bitmediyse o, bittiyse ertesi yılınki', () => {
    expect(upcomingWindow('2027-05-20', { from: 6, to: 7 })).toMatchObject({ year: 2027 });
    expect(upcomingWindow('2027-07-31', { from: 6, to: 7 })).toMatchObject({ year: 2027 });
    expect(upcomingWindow('2027-08-01', { from: 6, to: 7 })).toEqual({
      year: 2028,
      dueOn: '2028-06-01',
      windowEndsOn: '2028-07-31',
    });
    expect(upcomingWindow('2027-01-10', { from: 11, to: 2 })).toMatchObject({ year: 2026 });
    expect(upcomingWindow('2027-12-20', { from: 1, to: 2 })).toMatchObject({ year: 2028 });
  });

  it('öneri günü gelmeden LEAD_DAYS gün önce görünür, pencere bitince kaybolur', () => {
    const window = { dueOn: '2027-03-01', windowEndsOn: '2027-03-31' };
    expect(LEAD_DAYS).toBe(14);
    expect(isWithinLead('2027-02-14', window)).toBe(false);
    expect(isWithinLead('2027-02-15', window)).toBe(true);
    expect(isWithinLead('2027-03-31', window)).toBe(true);
    expect(isWithinLead('2027-04-01', window)).toBe(false);
    expect(isWithinLead('2027-02-28', window, 0)).toBe(false);
  });

  it('iki günden sonraki', () => {
    expect(laterOf('2027-03-01', '2027-02-01')).toBe('2027-03-01');
    expect(laterOf('2027-01-01', '2027-02-01')).toBe('2027-02-01');
  });
});
