import { createApiaryRepository } from '../../../data/repositories/ApiaryRepository';
import { createBusinessRepository } from '../../../data/repositories/BusinessRepository';
import { createHiveRepository } from '../../../data/repositories/HiveRepository';
import { createFixedClock } from '../../../lib/clock';
import { IDS } from '../../../test-utils/domain-fixtures';
import { createTestDatabase } from '../../../test-utils/test-database';

import {
  type ApiaryFormValues,
  createApiaryService,
  EMPTY_APIARY_FORM,
  toFormValues,
} from './ApiaryService';

jest.mock('expo-secure-store', () => ({}));

const T0 = '2026-12-03T10:00:00.000Z';

function setup() {
  const db = createTestDatabase();
  const clock = createFixedClock(T0);
  const apiaries = createApiaryRepository(db, clock);
  const businesses = createBusinessRepository(db, clock);
  const ids = [IDS.apiary, IDS.apiary2];
  const service = createApiaryService({
    apiaries,
    businesses,
    hives: createHiveRepository(db, clock),
    clock,
    createId: () => ids.shift() ?? IDS.record,
  });
  return { apiaries, businesses, service };
}

const values = (overrides: Partial<ApiaryFormValues> = {}): ApiaryFormValues => ({
  ...EMPTY_APIARY_FORM,
  name: 'Yayla Arılığı',
  ...overrides,
});

describe('ApiaryService.create', () => {
  it('adı kırparak, boş notu null yaparak kaydeder', () => {
    const { apiaries, service } = setup();

    const result = service.create(IDS.business, values({ name: '  Yayla  ', notes: '  ' }));

    expect(result).toMatchObject({ ok: true, apiary: { id: IDS.apiary, name: 'Yayla' } });
    expect(apiaries.getById(IDS.apiary)).toMatchObject({
      businessId: IDS.business,
      name: 'Yayla',
      notes: null,
      climateProfileCode: null,
      latitude: null,
      longitude: null,
      locationSource: null,
    });
  });

  it('telefondan alınan konumu gps olarak kaydeder', () => {
    const { service } = setup();
    const result = service.create(
      IDS.business,
      values({
        location: { kind: 'gps', latitude: 39.93336, longitude: 32.85974 },
        climateProfileCode: 'ic_anadolu',
      }),
    );
    expect(result).toMatchObject({
      ok: true,
      apiary: {
        latitude: 39.93336,
        longitude: 32.85974,
        locationSource: 'gps',
        climateProfileCode: 'ic_anadolu',
      },
    });
  });

  it('elle girilen konumu virgüllü ondalıkla kabul eder', () => {
    const { service } = setup();
    const result = service.create(
      IDS.business,
      values({ location: { kind: 'manual', latitude: '38,42', longitude: '27,14' } }),
    );
    expect(result).toMatchObject({
      ok: true,
      apiary: { latitude: 38.42, longitude: 27.14, locationSource: 'manual' },
    });
  });

  it('elle konum alanları boşsa konumsuz kaydeder', () => {
    const { service } = setup();
    const result = service.create(
      IDS.business,
      values({ location: { kind: 'manual', latitude: '', longitude: ' ' } }),
    );
    expect(result).toMatchObject({ ok: true, apiary: { locationSource: null, latitude: null } });
  });

  it('bütün alan hatalarını birlikte döner ve kaydetmez', () => {
    const { apiaries, service } = setup();

    const result = service.create(
      IDS.business,
      values({
        name: '   ',
        notes: 'x'.repeat(2001),
        location: { kind: 'manual', latitude: 'abc', longitude: '' },
      }),
    );

    expect(result).toEqual({
      ok: false,
      errors: { name: 'required', notes: 'too_long', latitude: 'invalid', longitude: 'required' },
    });
    expect(apiaries.watchByBusiness(IDS.business).all()).toEqual([]);
  });

  it('101 karakterlik ad çok uzundur', () => {
    const { service } = setup();
    expect(service.create(IDS.business, values({ name: 'a'.repeat(101) }))).toEqual({
      ok: false,
      errors: { name: 'too_long' },
    });
  });
});

describe('ApiaryService.update', () => {
  it('alanları değiştirir, konumu kaldırabilir', () => {
    const { apiaries, service } = setup();
    const created = service.create(
      IDS.business,
      values({ location: { kind: 'gps', latitude: 40, longitude: 30 } }),
    );
    if (!created.ok) throw new Error('kaydedilemedi');

    const result = service.update(
      created.apiary,
      values({ name: 'Ova', notes: 'Kuzey yamacı', location: { kind: 'none' } }),
    );

    expect(result).toMatchObject({ ok: true });
    expect(apiaries.getById(IDS.apiary)).toMatchObject({
      name: 'Ova',
      notes: 'Kuzey yamacı',
      latitude: null,
      longitude: null,
      locationSource: null,
    });
  });

  it('geçersiz değerde kaydı değiştirmez', () => {
    const { apiaries, service } = setup();
    const created = service.create(IDS.business, values());
    if (!created.ok) throw new Error('kaydedilemedi');

    expect(service.update(created.apiary, values({ name: '' }))).toEqual({
      ok: false,
      errors: { name: 'required' },
    });
    expect(apiaries.getById(IDS.apiary)?.name).toBe('Yayla Arılığı');
  });
});

describe('ApiaryService sorguları', () => {
  it('işletmenin arılıklarını ve tek arılığı verir', () => {
    const { service } = setup();
    service.create(IDS.business, values({ name: 'Ova' }));
    service.create(IDS.business, values({ name: 'Dağ' }));

    expect(
      service
        .watchApiaries(IDS.business)
        .all()
        .map((a) => a.name),
    ).toEqual(['Dağ', 'Ova']);
    expect(
      service
        .watchApiary(IDS.apiary)
        .all()
        .map((a) => a.name),
    ).toEqual(['Ova']);
  });
});

describe('toFormValues', () => {
  const base = {
    id: IDS.apiary,
    businessId: IDS.business,
    name: 'Yayla',
    notes: null,
    climateProfileCode: 'ege',
    createdAt: T0,
    updatedAt: T0,
    deletedAt: null,
  };

  it('konumsuz arılık', () => {
    expect(
      toFormValues({ ...base, latitude: null, longitude: null, locationSource: null }),
    ).toEqual({ name: 'Yayla', notes: '', climateProfileCode: 'ege', location: { kind: 'none' } });
  });

  it('gps konumu sayı olarak, elle konumu virgüllü metin olarak döner', () => {
    expect(
      toFormValues({ ...base, latitude: 39.9, longitude: 32.8, locationSource: 'gps' }).location,
    ).toEqual({ kind: 'gps', latitude: 39.9, longitude: 32.8 });
    expect(
      toFormValues({ ...base, latitude: 39.9, longitude: 32.8, locationSource: 'manual' }).location,
    ).toEqual({ kind: 'manual', latitude: '39,9', longitude: '32,8' });
  });
});
