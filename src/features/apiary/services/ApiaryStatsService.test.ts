import { createApiaryRepository } from '../../../data/repositories/ApiaryRepository';
import { createHarvestRepository } from '../../../data/repositories/HarvestRepository';
import { createHiveRepository } from '../../../data/repositories/HiveRepository';
import { createInspectionRepository } from '../../../data/repositories/InspectionRepository';
import { createTreatmentRepository } from '../../../data/repositories/TreatmentRepository';
import { createFixedClock } from '../../../lib/clock';
import {
  dashboardHarvest as harvest,
  dashboardHive as hive,
  dashboardInspection as inspection,
  dashboardTreatment as treatment,
  varroaSample,
} from '../../../test-utils/apiary-dashboard-mock';
import { IDS } from '../../../test-utils/domain-fixtures';
import { createTestDatabase } from '../../../test-utils/test-database';

import { createApiaryStatsService } from './ApiaryStatsService';

const strip = <T extends { createdAt: string; updatedAt: string; deletedAt: string | null }>({
  createdAt: _c,
  updatedAt: _u,
  deletedAt: _d,
  ...rest
}: T) => rest;

function setup() {
  const clock = createFixedClock('2026-12-20T10:00:00Z');
  const db = createTestDatabase();
  const repos = {
    apiaries: createApiaryRepository(db, clock),
    hives: createHiveRepository(db, clock),
    inspections: createInspectionRepository(db, clock),
    treatments: createTreatmentRepository(db, clock),
    harvests: createHarvestRepository(db, clock),
  };
  repos.apiaries.create({
    id: IDS.apiary,
    businessId: IDS.business,
    name: 'Yayla',
    climateProfileCode: null,
    latitude: null,
    longitude: null,
    locationSource: null,
    notes: null,
  });
  const service = createApiaryStatsService({ ...repos, clock });
  return { clock, repos, service };
}

describe('ApiaryStatsService', () => {
  it('arılığın kayıtlarını okur, sayıları ve uyarıları saate göre hesaplar', () => {
    const { clock, repos, service } = setup();
    repos.hives.create(strip(hive(1)));
    repos.hives.create(strip(hive(2)));
    repos.hives.create(strip(hive(3, { apiaryId: IDS.apiary2 })));
    repos.inspections.create(
      strip(
        inspection(1, '2026-12-15T09:00:00Z', { queenStatus: 'queenless', ...varroaSample(12) }),
      ),
    );
    repos.inspections.create(strip(inspection(2, '2026-12-01T09:00:00Z')));
    repos.treatments.create(strip(treatment(2, '2026-12-10')));
    repos.harvests.create(strip(harvest(1, '2026-07-01', 15)));
    repos.harvests.create(strip(harvest(3, '2026-07-01', 99)));

    const businessId = service.watchApiary(IDS.apiary).all()[0]!.businessId;
    const records = {
      hives: service.watchHives(IDS.apiary).all(),
      inspections: service.watchInspections(businessId).all(),
      treatments: service.watchTreatments(businessId).all(),
      harvests: service.watchHarvests(businessId).all(),
    };

    expect(service.stats(records)).toEqual({
      totalHives: 2,
      activeHives: 2,
      inspectedRecently: 1,
      notInspectedRecently: 1,
      inWithdrawal: 1,
      seasonHoneyKg: 15,
      averageVarroaPercent: 4,
    });
    expect(service.alerts(records)).toEqual([
      { kind: 'queenless', hives: [{ number: 1 }] },
      { kind: 'highVarroa', hives: [{ number: 1 }] },
      { kind: 'withdrawal', hives: [{ number: 2, safeOn: '2026-12-25' }] },
    ]);

    clock.set('2027-01-10T10:00:00Z');
    expect(service.stats(records).seasonHoneyKg).toBe(0);
    expect(service.alerts(records).map((alert) => alert.kind)).toEqual([
      'queenless',
      'highVarroa',
      'notInspected',
    ]);
  });
});
