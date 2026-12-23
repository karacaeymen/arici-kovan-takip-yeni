import {
  apiaryRecords,
  dashboardHive as hive,
  dashboardInspection as inspection,
  dashboardTreatment as treatment,
  varroaSample,
} from '../../test-utils/apiary-dashboard-mock';

import { computeApiaryAlerts } from './apiary-alerts';

const NOW = new Date('2026-12-20T10:00:00Z');
const RECENT = '2026-12-15T09:00:00Z';

describe('computeApiaryAlerts', () => {
  it('her şey yolundaysa uyarı yoktur', () => {
    const records = apiaryRecords({
      hives: [hive(1)],
      inspections: [inspection(1, RECENT, varroaSample(3))],
    });
    expect(computeApiaryAlerts(records, NOW)).toEqual([]);
  });

  it('son denetimdeki kraliçe durumuna ve son varroa ölçümüne göre uyarır', () => {
    const records = apiaryRecords({
      hives: [hive(3), hive(1), hive(2), hive(4), hive(5, { status: 'dead' })],
      inspections: [
        inspection(1, RECENT, { queenStatus: 'queenless' }),
        inspection(2, '2026-12-01T09:00:00Z', { queenStatus: 'queenless' }),
        inspection(2, RECENT, { queenStatus: 'eggs_seen' }),
        inspection(3, RECENT, { queenStatus: 'not_seen', ...varroaSample(9) }),
        inspection(4, '2026-12-01T09:00:00Z', varroaSample(12)),
        inspection(4, RECENT, { queenStatus: null }),
        inspection(5, RECENT, { queenStatus: 'queenless', ...varroaSample(30) }),
      ],
    });
    expect(computeApiaryAlerts(records, NOW)).toEqual([
      { kind: 'queenless', hives: [{ number: 1 }] },
      { kind: 'highVarroa', hives: [{ number: 3 }, { number: 4 }] },
      { kind: 'queenNotSeen', hives: [{ number: 3 }] },
    ]);
  });

  it('21 gündür denetlenmeyen kovanı bildirir; hiç denetlenmeyende eklenme gününden sayar', () => {
    const records = apiaryRecords({
      hives: [
        hive(1),
        hive(2),
        hive(3, { createdAt: '2026-11-01T08:00:00Z' }),
        hive(4, { createdAt: '2026-12-10T08:00:00Z' }),
      ],
      inspections: [inspection(1, '2026-11-29T10:00:00Z'), inspection(2, '2026-11-29T10:01:00Z')],
    });
    expect(computeApiaryAlerts(records, NOW)).toEqual([
      { kind: 'notInspected', hives: [{ number: 1 }, { number: 3 }] },
    ]);
  });

  it('arınmadaki kovanı en geç biten ilaçlamaya göre güvenli günle bildirir', () => {
    const records = apiaryRecords({
      hives: [hive(1), hive(2)],
      inspections: [inspection(1, RECENT), inspection(2, RECENT)],
      treatments: [
        treatment(1, '2026-12-10', { withdrawalDays: 14 }),
        treatment(1, '2026-12-01', { endedOn: '2026-12-21', withdrawalDays: 21 }),
        treatment(2, '2026-11-01', { endedOn: '2026-11-10', withdrawalDays: 7 }),
      ],
    });
    expect(computeApiaryAlerts(records, NOW)).toEqual([
      { kind: 'withdrawal', hives: [{ number: 1, safeOn: '2027-01-12' }] },
    ]);
  });
});
