import { createRepositories } from '../../../data/repositories';
import { createFixedClock } from '../../../lib/clock';
import { IDS } from '../../../test-utils/domain-fixtures';
import {
  createFeeding,
  createHarvest,
  createInspection,
  createQueen,
  createRelocation,
  createTreatment,
} from '../../../test-utils/hive-timeline-mock';
import { createTestDatabase } from '../../../test-utils/test-database';

import { activeWithdrawal, buildTimeline, createHiveTimelineService } from './HiveTimelineService';

jest.mock('expo-sqlite', () => ({ openDatabaseSync: jest.fn() }));

const EMPTY = {
  inspections: [],
  treatments: [],
  feedings: [],
  harvests: [],
  relocations: [],
  queens: [],
};

function setup(now = '2026-06-10T09:00:00.000Z') {
  const clock = createFixedClock(now);
  const repos = createRepositories(createTestDatabase(), clock);
  return createHiveTimelineService({ ...repos, clock });
}

describe('buildTimeline', () => {
  it('tüm kayıtları tek listede, en yeni gün önce sıralar', () => {
    const events = buildTimeline({
      inspections: [createInspection({ inspectedAt: '2026-06-05T12:00:00.000Z' })],
      treatments: [createTreatment({ startedOn: '2026-06-02' })],
      feedings: [createFeeding({ fedOn: '2026-06-07' })],
      harvests: [createHarvest({ harvestedOn: '2026-06-01' })],
      relocations: [createRelocation({ movedAt: '2026-06-03T12:00:00.000Z' })],
      queens: [createQueen({ introducedOn: '2026-06-06' })],
    });
    expect(events.map((event) => [event.kind, event.date])).toEqual([
      ['feeding', '2026-06-07'],
      ['queenIntroduced', '2026-06-06'],
      ['inspection', '2026-06-05'],
      ['relocation', '2026-06-03'],
      ['treatment', '2026-06-02'],
      ['harvest', '2026-06-01'],
    ]);
  });

  it('aynı gündeki olayları yazılış anına göre (en yeni önce) sıralar', () => {
    const events = buildTimeline({
      ...EMPTY,
      feedings: [
        createFeeding({ id: 'eski', createdAt: '2026-06-01T08:00:00.000Z' }),
        createFeeding({ id: 'yeni', createdAt: '2026-06-01T15:00:00.000Z' }),
      ],
      harvests: [createHarvest({ createdAt: '2026-06-01T10:00:00.000Z' })],
    });
    expect(events.map((event) => event.id)).toEqual([
      'feeding:yeni',
      'harvest:harv-1',
      'feeding:eski',
    ]);
  });

  it('kraliçenin verilişi ve ayrılışı ayrı olaylardır; aynı gün yeni kraliçe üsttedir', () => {
    const stamp = '2026-06-01T12:00:00.000Z';
    const events = buildTimeline({
      ...EMPTY,
      queens: [
        createQueen({ id: 'yeni', introducedOn: '2026-06-01', createdAt: stamp, updatedAt: stamp }),
        createQueen({
          id: 'eski',
          birthYear: 2023,
          introducedOn: '2025-04-01',
          endedOn: '2026-06-01',
          endReason: 'replaced',
          createdAt: '2025-04-01T12:00:00.000Z',
          updatedAt: stamp,
        }),
      ],
    });
    expect(events.map((event) => event.id)).toEqual([
      'queenIntroduced:yeni',
      'queenEnded:eski',
      'queenIntroduced:eski',
    ]);
    expect(events[0]).toMatchObject({ color: 'blue', yearLabel: '25' });
  });

  it('taşımada arılık adlarını, ilaçlamada arınmanın son gününü ekler', () => {
    const events = buildTimeline({
      ...EMPTY,
      relocations: [createRelocation()],
      treatments: [createTreatment()],
      apiaryNames: new Map([[IDS.apiary2, 'Yayla']]),
    });
    expect(events).toEqual([
      expect.objectContaining({ kind: 'relocation', fromName: null, toName: 'Yayla' }),
      expect.objectContaining({ kind: 'treatment', withdrawalEndsOn: '2026-06-17' }),
    ]);
  });
});

describe('activeWithdrawal', () => {
  const treatment = createTreatment({ startedOn: '2026-06-01', endedOn: '2026-06-03' });

  it.each([
    ['2026-05-31', false],
    ['2026-06-01', true],
    ['2026-06-17', true],
    ['2026-06-18', false],
  ] as const)('%s günü arınma sürüyor: %s', (today, active) => {
    expect(activeWithdrawal([treatment], today) !== null).toBe(active);
  });

  it('bitmemiş ilaçlama arınma süresi geçse de sürer; arınmasız bitmiş ilaç sayılmaz', () => {
    const running = createTreatment({ id: 'r', endedOn: null, withdrawalDays: 0 });
    const zero = createTreatment({ id: 'z', withdrawalDays: 0 });
    expect(activeWithdrawal([zero, running], '2026-09-01')).toEqual({
      treatment: running,
      endsOn: null,
      ongoing: true,
    });
    expect(activeWithdrawal([zero], '2026-06-02')).toBeNull();
  });

  it('birden çok ilaçlamada arınması en geç biteni verir', () => {
    const later = createTreatment({ id: 'l', withdrawalDays: 30 });
    expect(activeWithdrawal([treatment, later], '2026-06-10')?.treatment.id).toBe('l');
  });
});

describe('HiveTimelineService.overview', () => {
  it('şu anki kraliçeyi, son denetimi ve süren arınmayı verir', () => {
    const service = setup();
    const current = createQueen();
    const overview = service.overview({
      queens: [current, createQueen({ id: 'eski', endedOn: '2026-05-12', endReason: 'died' })],
      inspections: [
        createInspection({ id: 'a', inspectedAt: '2026-06-02T12:00:00.000Z' }),
        createInspection({ id: 'b', inspectedAt: '2026-06-08T12:00:00.000Z' }),
      ],
      treatments: [createTreatment()],
    });
    expect(overview.queen).toEqual({ queen: current, color: 'blue', yearLabel: '25', ageYears: 1 });
    expect(overview.lastInspection).toMatchObject({ date: '2026-06-08', inspection: { id: 'b' } });
    expect(overview.withdrawal).toMatchObject({ endsOn: '2026-06-17', ongoing: false });
  });

  it('kayıt yoksa her şey boştur', () => {
    expect(setup().overview(EMPTY)).toEqual({
      queen: null,
      lastInspection: null,
      withdrawal: null,
    });
  });

  it('canlı sorgular kovanın kayıtlarını getirir', () => {
    const service = setup();
    expect(service.watchHive(IDS.hive).all()).toEqual([]);
    expect(service.watchInspections(IDS.hive).all()).toEqual([]);
    expect(service.watchTreatments(IDS.hive).all()).toEqual([]);
    expect(service.watchFeedings(IDS.hive).all()).toEqual([]);
    expect(service.watchHarvests(IDS.hive).all()).toEqual([]);
    expect(service.watchRelocations(IDS.hive).all()).toEqual([]);
    expect(service.watchQueens(IDS.hive).all()).toEqual([]);
    expect(service.watchApiaries(IDS.business).all()).toEqual([]);
  });
});
