import { createRepositories } from '../../../data/repositories';
import type { Queen } from '../../../domain/entities/queen';
import { createFixedClock } from '../../../lib/clock';
import { IDS } from '../../../test-utils/domain-fixtures';
import { createTestDatabase } from '../../../test-utils/test-database';

import { createQueenService, type QueenFormValues } from './QueenService';

jest.mock('expo-sqlite', () => ({ openDatabaseSync: jest.fn() }));

// Gün ortası (UTC 09:00): her saat diliminde yerel gün 15 Haziran 2026'dır.
const T0 = '2026-06-15T09:00:00.000Z';
const HIVE = { id: IDS.hive, businessId: IDS.business };

function setup() {
  const clock = createFixedClock(T0);
  const repos = createRepositories(createTestDatabase(), clock);
  let next = 0;
  const service = createQueenService({
    queens: repos.queens,
    hives: repos.hives,
    clock,
    createId: () => `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`,
  });
  return { clock, repos, service };
}

function values(overrides: Partial<QueenFormValues> = {}): QueenFormValues {
  return {
    birthYear: '2025',
    isMarked: true,
    origin: 'purchased',
    introducedOn: '12.05.2026',
    notes: '',
    previousEndReason: 'replaced',
    ...overrides,
  };
}

function add(service: ReturnType<typeof setup>['service'], overrides: Partial<QueenFormValues>) {
  const result = service.add(HIVE, values(overrides));
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.queen;
}

describe('QueenService.emptyForm', () => {
  it('veriliş tarihini saate göre bugün olarak önerir', () => {
    const { service } = setup();
    expect(service.emptyForm()).toEqual({
      birthYear: '',
      isMarked: false,
      origin: 'unknown',
      introducedOn: '15.06.2026',
      notes: '',
      previousEndReason: 'replaced',
    });
  });
});

describe('QueenService.add', () => {
  it('kraliçeyi kovana ve işletmeye bağlayarak kaydeder ve kuyruğa alır', () => {
    const { repos, service } = setup();

    const result = service.add(HIVE, values({ notes: ' sakin ' }));

    expect(result).toMatchObject({ ok: true });
    expect(repos.queens.listByHive(IDS.hive)).toEqual([
      expect.objectContaining({
        businessId: IDS.business,
        hiveId: IDS.hive,
        birthYear: 2025,
        isMarked: true,
        origin: 'purchased',
        introducedOn: '2026-05-12',
        endedOn: null,
        endReason: null,
        notes: 'sakin',
      }),
    ]);
    expect(repos.outbox.count()).toBe(1);
  });

  it('boş doğum yılı "bilinmiyor" olarak saklanır', () => {
    const { service } = setup();
    expect(add(service, { birthYear: '' }).birthYear).toBeNull();
  });

  it('kovandaki kraliçeyi yenisinin veriliş günüyle ve seçilen nedenle kapatır', () => {
    const { repos, service } = setup();
    const old = add(service, { introducedOn: '01.04.2025', birthYear: '2024' });

    const fresh = add(service, { introducedOn: '12.05.2026', previousEndReason: 'died' });

    expect(repos.queens.getById(old.id)).toMatchObject({
      endedOn: '2026-05-12',
      endReason: 'died',
    });
    expect(repos.queens.getCurrentForHive(IDS.hive)?.id).toBe(fresh.id);
    // Eski kraliçenin eklenmesi ve kapatılması kuyrukta tek kayıtta birleşir.
    expect(repos.outbox.count()).toBe(2);
  });

  it.each<[Partial<QueenFormValues>, object]>([
    [{ birthYear: '25' }, { birthYear: 'invalid' }],
    [{ birthYear: '2027' }, { birthYear: 'future' }],
    [{ birthYear: '1999' }, { birthYear: 'too_old' }],
    [{ introducedOn: '31.02.2026' }, { introducedOn: 'invalid' }],
    [{ introducedOn: '16.06.2026' }, { introducedOn: 'future' }],
    [{ notes: 'a'.repeat(2001) }, { notes: 'too_long' }],
    [
      { birthYear: 'x', introducedOn: '' },
      { birthYear: 'invalid', introducedOn: 'invalid' },
    ],
  ])('hatalı değerleri kaydetmez: %p', (overrides, errors) => {
    const { repos, service } = setup();
    expect(service.add(HIVE, values(overrides))).toEqual({ ok: false, errors });
    expect(repos.queens.listByHive(IDS.hive)).toEqual([]);
    expect(repos.outbox.count()).toBe(0);
  });

  it('şu anki kraliçeden önceki bir tarihle yeni kraliçe eklenmez; eskisi açık kalır', () => {
    const { repos, service } = setup();
    const old = add(service, { introducedOn: '01.05.2026' });

    const result = service.add(HIVE, values({ introducedOn: '30.04.2026' }));

    expect(result).toEqual({ ok: false, errors: { introducedOn: 'before_current' } });
    expect(repos.queens.getById(old.id)?.endedOn).toBeNull();
  });

  it('aynı gün verilen yeni kraliçe kabul edilir', () => {
    const { service } = setup();
    add(service, { introducedOn: '12.05.2026' });
    expect(service.add(HIVE, values({ introducedOn: '12.05.2026' }))).toMatchObject({ ok: true });
  });
});

describe('QueenService.endCurrent', () => {
  it('şu anki kraliçeyi bugünle ve nedenle kapatır; kovan kraliçesiz kalır', () => {
    const { repos, service } = setup();
    const queen = add(service, {});

    expect(service.endCurrent(IDS.hive, 'swarmed')).toMatchObject({
      id: queen.id,
      endedOn: '2026-06-15',
      endReason: 'swarmed',
    });
    expect(repos.queens.getCurrentForHive(IDS.hive)).toBeUndefined();
  });

  it('kraliçe yoksa bir şey yapmaz', () => {
    const { repos, service } = setup();
    expect(service.endCurrent(IDS.hive, 'died')).toBeNull();
    expect(repos.outbox.count()).toBe(0);
  });

  it('veriliş günü bugünden sonraysa (başka cihazın saati) o günle kapatır', () => {
    const { clock, repos, service } = setup();
    clock.set('2026-07-01T09:00:00.000Z');
    const queen = add(service, { introducedOn: '01.07.2026' });
    clock.set(T0);

    service.endCurrent(IDS.hive, 'unknown');

    expect(repos.queens.getById(queen.id)?.endedOn).toBe('2026-07-01');
  });
});

describe('QueenService.summarize', () => {
  const queen = (overrides: Partial<Queen>): Queen => ({
    id: IDS.record,
    businessId: IDS.business,
    hiveId: IDS.hive,
    birthYear: 2025,
    isMarked: true,
    origin: 'purchased',
    introducedOn: '2026-05-12',
    endedOn: null,
    endReason: null,
    notes: null,
    createdAt: T0,
    updatedAt: T0,
    deletedAt: null,
    ...overrides,
  });

  it('işaretli kraliçenin rengini, kısa yılını ve yaşını saate göre hesaplar', () => {
    const { clock, service } = setup();
    expect(service.summarize(queen({}))).toMatchObject({
      color: 'blue',
      yearColor: 'blue',
      yearLabel: '25',
      ageYears: 1,
    });
    clock.set('2028-06-15T09:00:00.000Z');
    expect(service.summarize(queen({})).ageYears).toBe(3);
  });

  it('işaretsiz kraliçenin diski renksiz, yılın rengi yine bilinir', () => {
    const { service } = setup();
    expect(service.summarize(queen({ isMarked: false }))).toMatchObject({
      color: null,
      yearColor: 'blue',
    });
  });

  it('yılı bilinmeyen kraliçe için renk, yıl ve yaş boştur', () => {
    const { service } = setup();
    expect(service.summarize(queen({ birthYear: null }))).toMatchObject({
      color: null,
      yearColor: null,
      yearLabel: null,
      ageYears: null,
    });
  });

  it('bu yılın rengini saatten verir', () => {
    const { clock, service } = setup();
    expect(service.thisYearColor()).toBe('white');
    clock.set('2027-06-15T09:00:00.000Z');
    expect(service.thisYearColor()).toBe('yellow');
  });
});
