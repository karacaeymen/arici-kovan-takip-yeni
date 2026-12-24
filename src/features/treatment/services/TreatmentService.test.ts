import { createRepositories } from '../../../data/repositories';
import { createFixedClock } from '../../../lib/clock';
import { IDS } from '../../../test-utils/domain-fixtures';
import { createTestDatabase } from '../../../test-utils/test-database';

import {
  createTreatmentService,
  TREATMENT_PRODUCTS_TABLE,
  type TreatmentFormValues,
} from './TreatmentService';

jest.mock('expo-sqlite', () => ({ openDatabaseSync: jest.fn() }));

const T0 = '2026-12-23T09:00:00.000Z';
const HIVE2 = '0b6f2d3e-6f0a-4c1e-9d2b-1a2b3c4d5e08';
const HIVES = [
  { id: IDS.hive, businessId: IDS.business },
  { id: HIVE2, businessId: IDS.business },
];

function setup() {
  const clock = createFixedClock(T0);
  const repos = createRepositories(createTestDatabase(), clock);
  let next = 0;
  const service = createTreatmentService({
    treatments: repos.treatments,
    hives: repos.hives,
    businesses: repos.businesses,
    referenceCache: repos.referenceCache,
    clock,
    createId: () => `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`,
  });
  return { repos, service };
}

const values = (overrides: Partial<TreatmentFormValues> = {}): TreatmentFormValues => ({
  productCode: 'Oksalik asit',
  productName: null,
  startedOn: '20.12.2026',
  endedOn: '',
  dose: '',
  withdrawalDays: '14',
  notes: '',
  ...overrides,
});

describe('TreatmentService.create', () => {
  it('her kovana bir kayıt yazar; tarihler takvim gününe çevrilir, boş metinler null olur', () => {
    const { repos, service } = setup();

    const result = service.create(
      HIVES,
      values({ endedOn: '22.12.2026', dose: ' 2 şerit ', notes: '' }),
    );

    expect(result.ok).toBe(true);
    for (const hiveId of [IDS.hive, HIVE2]) {
      expect(repos.treatments.listByHive(hiveId)).toEqual([
        expect.objectContaining({
          hiveId,
          productCode: 'Oksalik asit',
          startedOn: '2026-12-20',
          endedOn: '2026-12-22',
          dose: '2 şerit',
          withdrawalDays: 14,
          notes: null,
          createdAt: T0,
        }),
      ]);
    }
  });

  it('alan hatalarını döndürür ve hiçbir şey yazmaz', () => {
    const { repos, service } = setup();

    expect(
      service.create(
        HIVES,
        values({
          productCode: ' ',
          startedOn: '31.02.2026',
          withdrawalDays: '',
          dose: 'x'.repeat(101),
        }),
      ),
    ).toEqual({
      ok: false,
      errors: {
        productCode: 'required',
        startedOn: 'invalid',
        withdrawalDays: 'required',
        dose: 'too_long',
      },
    });
    expect(
      service.create(
        HIVES,
        values({
          productCode: 'x'.repeat(51),
          startedOn: '24.12.2026',
          withdrawalDays: '400',
          notes: 'x'.repeat(2001),
        }),
      ),
    ).toEqual({
      ok: false,
      errors: {
        productCode: 'too_long',
        startedOn: 'future',
        withdrawalDays: 'invalid',
        notes: 'too_long',
      },
    });
    expect(service.create(HIVES, values({ endedOn: '19.12.2026' }))).toEqual({
      ok: false,
      errors: { endedOn: 'before_start' },
    });
    expect(service.create(HIVES, values({ endedOn: '1.1.2027' }))).toEqual({
      ok: false,
      errors: { endedOn: 'future' },
    });
    expect(service.create([], values())).toEqual({ ok: false, errors: { form: 'no_hives' } });
    expect(repos.treatments.listByHive(IDS.hive)).toEqual([]);
  });
});

describe('TreatmentService sorguları', () => {
  it('boş formda başlangıç bugündür', () => {
    expect(setup().service.emptyForm()).toMatchObject({ startedOn: '23.12.2026', endedOn: '' });
  });

  it('arınma önizlemesi bitişten, bitiş yoksa başlangıçtan sayar', () => {
    const { service } = setup();
    expect(service.withdrawalPreview(values({ endedOn: '22.12.2026' }))).toEqual({
      kind: 'until',
      date: '05.01.2027',
    });
    expect(service.withdrawalPreview(values())).toEqual({ kind: 'until', date: '03.01.2027' });
    expect(service.withdrawalPreview(values({ withdrawalDays: '0' }))).toEqual({ kind: 'none' });
    expect(service.withdrawalPreview(values({ withdrawalDays: '' }))).toBeNull();
    expect(service.withdrawalPreview(values({ endedOn: '1.1' }))).toBeNull();
  });

  it('ürün listesini önbellekten okur; geçersiz arınma süresi null olur', () => {
    const { repos, service } = setup();
    expect(service.toProducts(service.watchProducts().all())).toEqual([]);

    repos.referenceCache.save(
      TREATMENT_PRODUCTS_TABLE,
      1,
      [
        {
          code: 'apivar',
          sortOrder: 1,
          data: { name: 'Apivar', withdrawalDays: 0, reviewStatus: 'verified' },
        },
        {
          code: 'varroset',
          sortOrder: 2,
          data: { withdrawalDays: 'bilinmiyor', reviewStatus: 'verified' },
        },
      ],
      T0,
    );
    expect(service.toProducts(service.watchProducts().all())).toEqual([
      { code: 'apivar', name: 'Apivar', withdrawalDays: 0 },
      { code: 'varroset', name: 'varroset', withdrawalDays: null },
    ]);
  });

  it('doğrulanmamış üründe arınma süresini forma taşımaz', () => {
    const { repos, service } = setup();
    repos.referenceCache.save(
      TREATMENT_PRODUCTS_TABLE,
      1,
      [
        {
          code: 'rulamit_va',
          sortOrder: 1,
          data: { name: 'Rulamit-Va', withdrawalDays: 30, reviewStatus: 'secondary' },
        },
        {
          code: 'eski',
          sortOrder: 2,
          data: { name: 'Eski kayıt', withdrawalDays: 14 },
        },
      ],
      T0,
    );
    expect(service.toProducts(service.watchProducts().all())).toEqual([
      { code: 'rulamit_va', name: 'Rulamit-Va', withdrawalDays: null },
      { code: 'eski', name: 'Eski kayıt', withdrawalDays: null },
    ]);
  });
});
