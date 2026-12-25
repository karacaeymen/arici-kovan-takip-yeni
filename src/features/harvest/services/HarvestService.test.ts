import { createRepositories } from '../../../data/repositories';
import { createFixedClock } from '../../../lib/clock';
import { IDS } from '../../../test-utils/domain-fixtures';
import { createTestDatabase } from '../../../test-utils/test-database';

import { createHarvestService, type HarvestFormValues } from './HarvestService';

jest.mock('expo-sqlite', () => ({ openDatabaseSync: jest.fn() }));

const T0 = '2026-08-20T09:00:00.000Z';
const HIVE2 = '0b6f2d3e-6f0a-4c1e-9d2b-1a2b3c4d5e08';
const HIVES = [
  { id: IDS.hive, businessId: IDS.business, number: 3 },
  { id: HIVE2, businessId: IDS.business, number: 7 },
];

function setup() {
  const clock = createFixedClock(T0);
  const repos = createRepositories(createTestDatabase(), clock);
  let next = 0;
  const service = createHarvestService({
    harvests: repos.harvests,
    treatments: repos.treatments,
    hives: repos.hives,
    businesses: repos.businesses,
    clock,
    createId: () => `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`,
  });
  const treat = (hiveId: string, endedOn: string | null, productCode = 'amitraz') =>
    repos.treatments.create({
      id: `00000000-0000-4000-9000-${String(++next).padStart(12, '0')}`,
      businessId: IDS.business,
      hiveId,
      productCode,
      startedOn: '2026-08-01',
      endedOn,
      dose: null,
      withdrawalDays: 14,
      notes: null,
    });
  return { repos, service, treat };
}

const values = (overrides: Partial<HarvestFormValues> = {}): HarvestFormValues => ({
  harvestedOn: '20.08.2026',
  frameCount: '',
  weightKg: '12,5',
  notes: '',
  ...overrides,
});

describe('HarvestService.emptyForm', () => {
  it('sağım gününü bugün olarak önerir', () => {
    expect(setup().service.emptyForm()).toEqual({
      harvestedOn: '20.08.2026',
      frameCount: '',
      weightKg: '',
      notes: '',
    });
  });
});

describe('HarvestService.create', () => {
  it('her kovana ayrı kayıt yazar; virgüllü ağırlığı okur', () => {
    const { repos, service } = setup();
    const result = service.create(HIVES, values({ frameCount: ' 6 ', notes: 'kestane' }));

    expect(result.status).toBe('saved');
    for (const hive of HIVES) {
      expect(repos.harvests.listByHive(hive.id)).toEqual([
        expect.objectContaining({
          harvestedOn: '2026-08-20',
          frameCount: 6,
          weightKg: 12.5,
          withdrawalWarningAcknowledged: false,
          notes: 'kestane',
        }),
      ]);
    }
  });

  it('arınma süresi dolmamışsa yazmaz, çakışmaları döndürür', () => {
    const { repos, service, treat } = setup();
    const ended = treat(HIVE2, '2026-08-10');
    const ongoing = treat(HIVE2, null, 'oxalic-acid');
    treat(IDS.hive, '2026-08-05');

    expect(service.create(HIVES, values())).toEqual({
      status: 'conflict',
      conflicts: [
        {
          hiveId: HIVE2,
          hiveNumber: 7,
          treatmentId: ongoing.id,
          productCode: 'oxalic-acid',
          safeOn: null,
        },
        {
          hiveId: HIVE2,
          hiveNumber: 7,
          treatmentId: ended.id,
          productCode: 'amitraz',
          safeOn: '2026-08-25',
        },
      ],
    });
    expect(repos.harvests.listByHive(HIVE2)).toEqual([]);
    expect(repos.harvests.listByHive(IDS.hive)).toEqual([]);
  });

  it('onaylanınca kaydeder; yalnızca çakışan kovanı işaretler', () => {
    const { repos, service, treat } = setup();
    treat(HIVE2, '2026-08-10');

    expect(service.create(HIVES, values(), { acknowledged: true }).status).toBe('saved');
    expect(repos.harvests.listByHive(HIVE2)[0]?.withdrawalWarningAcknowledged).toBe(true);
    expect(repos.harvests.listByHive(IDS.hive)[0]?.withdrawalWarningAcknowledged).toBe(false);
  });

  it('arınma süresi dolduğu gün sağım çakışmaz', () => {
    const { service, treat } = setup();
    treat(IDS.hive, '2026-08-05');
    expect(service.create(HIVES.slice(0, 1), values()).status).toBe('saved');
  });

  it('hatalı tarih, miktar ve uzun notu reddeder', () => {
    const { repos, service } = setup();
    expect(service.create(HIVES, values({ harvestedOn: '31.02.2026' }))).toEqual({
      status: 'invalid',
      errors: { harvestedOn: 'invalid' },
    });
    expect(service.create(HIVES, values({ harvestedOn: '21.08.2026' }))).toEqual({
      status: 'invalid',
      errors: { harvestedOn: 'future' },
    });
    expect(service.create(HIVES, values({ weightKg: '', frameCount: '' }))).toEqual({
      status: 'invalid',
      errors: { amount: 'required' },
    });
    expect(service.create(HIVES, values({ weightKg: '12,555', frameCount: '2a' }))).toEqual({
      status: 'invalid',
      errors: { weightKg: 'invalid', frameCount: 'invalid' },
    });
    expect(service.create(HIVES, values({ weightKg: '0', frameCount: '0' }))).toEqual({
      status: 'invalid',
      errors: { weightKg: 'invalid', frameCount: 'invalid' },
    });
    expect(service.create(HIVES, values({ weightKg: '1001' }))).toEqual({
      status: 'invalid',
      errors: { weightKg: 'invalid' },
    });
    expect(service.create(HIVES, values({ notes: 'a'.repeat(2001) }))).toEqual({
      status: 'invalid',
      errors: { notes: 'too_long' },
    });
    expect(repos.harvests.listByHive(IDS.hive)).toEqual([]);
  });

  it('kovansız çağrıyı reddeder', () => {
    expect(() => setup().service.create([], values())).toThrow('kovan seçilmedi');
  });
});
