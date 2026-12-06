import { createRepositories } from '../../../data/repositories';
import { createFixedClock } from '../../../lib/clock';
import { IDS } from '../../../test-utils/domain-fixtures';
import { createTestDatabase } from '../../../test-utils/test-database';

import { createHiveService, EMPTY_HIVE_FORM, type HiveFormValues } from './HiveService';

jest.mock('expo-sqlite', () => ({ openDatabaseSync: jest.fn() }));

const T0 = '2026-12-05T09:00:00.000Z';
const APIARY = { id: IDS.apiary, businessId: IDS.business };

function setup() {
  const clock = createFixedClock(T0);
  const repos = createRepositories(createTestDatabase(), clock);
  let next = 0;
  const service = createHiveService({
    hives: repos.hives,
    apiaries: repos.apiaries,
    businesses: repos.businesses,
    clock,
    createId: () => `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`,
  });
  return { repos, service };
}

const values = (overrides: Partial<HiveFormValues> = {}): HiveFormValues => ({
  ...EMPTY_HIVE_FORM,
  number: '1',
  ...overrides,
});

describe('HiveService.create', () => {
  it('aktif kovanı arılığa ve işletmeye bağlayarak kaydeder; boş ad ve not null olur', () => {
    const { repos, service } = setup();

    const result = service.create(APIARY, values({ number: ' 7 ', name: '  ', notes: '' }));

    expect(result).toMatchObject({ ok: true, hive: { number: 7 } });
    expect(repos.hives.listByApiary(IDS.apiary)).toEqual([
      expect.objectContaining({
        businessId: IDS.business,
        apiaryId: IDS.apiary,
        number: 7,
        name: null,
        notes: null,
        status: 'active',
        createdAt: T0,
      }),
    ]);
    expect(repos.outbox.count()).toBe(1);
  });

  it('adı ve notu kırparak saklar', () => {
    const { service } = setup();
    const result = service.create(APIARY, values({ name: ' Ana kovan ', notes: ' sakin ' }));
    expect(result).toMatchObject({ ok: true, hive: { name: 'Ana kovan', notes: 'sakin' } });
  });

  it('işletmede kullanılan numarayı (başka arılıkta da olsa) reddeder', () => {
    const { repos, service } = setup();
    service.create({ id: IDS.apiary2, businessId: IDS.business }, values({ number: '3' }));

    expect(service.create(APIARY, values({ number: '3' }))).toEqual({
      ok: false,
      errors: { number: 'taken' },
    });
    expect(repos.hives.listByApiary(IDS.apiary)).toEqual([]);
  });

  it('tüm alan hatalarını birlikte döner', () => {
    const { service } = setup();
    expect(
      service.create(
        APIARY,
        values({ number: 'abc', name: 'x'.repeat(51), notes: 'y'.repeat(2001) }),
      ),
    ).toEqual({ ok: false, errors: { number: 'invalid', name: 'too_long', notes: 'too_long' } });
  });
});

describe('HiveService.suggestNumber', () => {
  it('işletmedeki en büyük numaradan bir fazlasını önerir', () => {
    const { service } = setup();
    expect(service.suggestNumber(IDS.business)).toBe(1);
    service.create(APIARY, values({ number: '4' }));
    expect(service.suggestNumber(IDS.business)).toBe(5);
  });
});

describe('HiveService.createRange', () => {
  it('aralıktaki kovanları sırayla ve tek seferde ekler', () => {
    const { repos, service } = setup();

    const result = service.createRange(APIARY, { from: '5', to: '8' });

    expect(result.ok && result.hives.map((h) => h.number)).toEqual([5, 6, 7, 8]);
    expect(repos.hives.listByApiary(IDS.apiary).map((h) => h.number)).toEqual([5, 6, 7, 8]);
    expect(new Set(repos.hives.listByApiary(IDS.apiary).map((h) => h.id)).size).toBe(4);
    expect(repos.outbox.count()).toBe(4);
  });

  it('aralıkta kullanılan numara varsa hiçbirini eklemez', () => {
    const { repos, service } = setup();
    service.create(APIARY, values({ number: '6' }));

    expect(service.createRange(APIARY, { from: '5', to: '8' })).toEqual({
      ok: false,
      errors: { range: 'taken', taken: [6] },
    });
    expect(repos.hives.listByApiary(IDS.apiary).map((h) => h.number)).toEqual([6]);
  });

  it('alan hatalarını döner', () => {
    const { service } = setup();
    expect(service.createRange(APIARY, { from: '', to: '3' })).toEqual({
      ok: false,
      errors: { from: 'required' },
    });
  });
});

describe('HiveService.setStatus', () => {
  it('seçilen kovanların durumunu birlikte değiştirir', () => {
    const { repos, service } = setup();
    const result = service.createRange(APIARY, { from: '1', to: '3' });
    const ids = result.ok ? result.hives.slice(0, 2).map((h) => h.id) : [];

    service.setStatus(ids, 'dead');

    expect(repos.hives.listByApiary(IDS.apiary).map((h) => h.status)).toEqual([
      'dead',
      'dead',
      'active',
    ]);
  });

  it('geçersiz durumu reddeder', () => {
    const { service } = setup();
    expect(() => service.setStatus([], 'kayıp' as never)).toThrow();
  });
});
