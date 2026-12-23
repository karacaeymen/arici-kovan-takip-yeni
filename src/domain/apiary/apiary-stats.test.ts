import {
  apiaryRecords,
  dashboardHarvest as harvest,
  dashboardHive as hive,
  dashboardInspection as inspection,
  dashboardTreatment as treatment,
  varroaSample,
} from '../../test-utils/apiary-dashboard-mock';

import { computeApiaryStats } from './apiary-stats';

const NOW = new Date('2026-12-20T10:00:00Z');

describe('computeApiaryStats', () => {
  it('kayıt yoksa sıfırlar ve ölçümsüz varroa verir', () => {
    expect(computeApiaryStats(apiaryRecords(), NOW)).toEqual({
      totalHives: 0,
      activeHives: 0,
      inspectedRecently: 0,
      notInspectedRecently: 0,
      inWithdrawal: 0,
      seasonHoneyKg: 0,
      averageVarroaPercent: null,
    });
  });

  it('aktif kovanları, son 14 günün denetimini ve arınmayı sayar', () => {
    const stats = computeApiaryStats(
      apiaryRecords({
        hives: [hive(1), hive(2), hive(3), hive(4, { status: 'dead' })],
        inspections: [
          inspection(1, '2026-12-10T09:00:00Z'),
          inspection(2, '2026-11-01T09:00:00Z'),
          // 14 gün dolmadan bir dakika önce: hâlâ yakın tarihli.
          inspection(2, '2026-12-06T10:01:00Z'),
          inspection(4, '2026-12-19T09:00:00Z'),
        ],
        treatments: [
          treatment(1, '2026-12-15'),
          treatment(2, '2026-11-01', { endedOn: '2026-11-20', withdrawalDays: 14 }),
          treatment(3, '2026-12-01', { withdrawalDays: 0 }),
          treatment(4, '2026-12-18'),
        ],
      }),
      NOW,
    );
    expect(stats).toMatchObject({
      totalHives: 4,
      activeHives: 3,
      inspectedRecently: 2,
      notInspectedRecently: 1,
      inWithdrawal: 1,
    });
  });

  it('bu yılın balını toplar; başka yılı ve başka arılığın kovanını saymaz', () => {
    const stats = computeApiaryStats(
      apiaryRecords({
        hives: [hive(1), hive(2, { status: 'sold' })],
        harvests: [
          harvest(1, '2026-06-01', 12.25),
          harvest(2, '2026-08-01', 8.1),
          harvest(1, '2026-09-01', null),
          harvest(1, '2025-08-01', 30),
          harvest(9, '2026-08-01', 50),
        ],
      }),
      NOW,
    );
    expect(stats.seasonHoneyKg).toBe(20.4);
  });

  it('aktif kovanların son ölçülen varroa oranının ortalamasını verir', () => {
    const stats = computeApiaryStats(
      apiaryRecords({
        hives: [hive(1), hive(2), hive(3, { status: 'dead' })],
        inspections: [
          inspection(1, '2026-11-01T09:00:00Z', varroaSample(30)),
          inspection(1, '2026-12-01T09:00:00Z', varroaSample(3)),
          // Ölçümsüz daha yeni denetim, son ölçümü değiştirmez.
          inspection(1, '2026-12-15T09:00:00Z'),
          inspection(2, '2026-12-01T09:00:00Z', varroaSample(12)),
          inspection(2, '2026-12-02T09:00:00Z', {
            varroaMethod: 'sticky_board',
            varroaMiteCount: 40,
          }),
          inspection(3, '2026-12-01T09:00:00Z', varroaSample(60)),
        ],
      }),
      NOW,
    );
    // Kovan 1: %1, kovan 2: %4 → ortalama %2,5.
    expect(stats.averageVarroaPercent).toBe(2.5);
  });
});
