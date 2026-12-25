import { createRepositories } from '../../data/repositories';
import type { RecommendationDraft } from '../../domain/calendar/Recommendation';
import type { Rule } from '../../domain/calendar/Rule';
import type { RuleContext } from '../../domain/calendar/RuleContext';
import { taskSchema } from '../../domain/entities/task';
import { createFixedClock } from '../../lib/clock';
import { setErrorReporter } from '../../lib/observability/report';
import { IDS } from '../../test-utils/domain-fixtures';
import { climateProfile, PROFILE_CODE } from '../../test-utils/rule-fixtures';
import { createTestDatabase } from '../../test-utils/test-database';
import { RAINY_DAY, weatherSignals } from '../../test-utils/weather-fixtures';

import { CLIMATE_PROFILES_TABLE, createTaskMaterializerService } from './TaskMaterializerService';

jest.mock('expo-sqlite', () => ({ openDatabaseSync: jest.fn() }));

const NOW = '2027-03-10T09:00:00.000Z';
const HIVE = '0b6f2d3e-6f0a-4c1e-9d2b-1a2b3c4d5e08';

/** Her aktif kovan için `period` döneminde bir öneri üreten sahte kural. */
function perHiveRule(
  draft: (context: RuleContext) => Partial<RecommendationDraft> | null,
  id = 'test-rule',
): Rule {
  return {
    id,
    kind: 'inspection',
    evaluate: (context) =>
      context.hives.flatMap(({ hive }) => {
        const overrides = draft(context);
        if (overrides === null) return [];
        return [
          {
            hiveId: hive.id,
            period: '2027',
            dueOn: '2027-03-15',
            priority: 'normal',
            title: {
              key: 'calendar.rules.inspectionDue.title',
              params: { hiveNumber: hive.number },
            },
            ...overrides,
          },
        ];
      }),
  };
}

function setup(
  rules?: readonly Rule[],
  weather?: Parameters<typeof createTaskMaterializerService>[0]['weather'],
) {
  const clock = createFixedClock(NOW);
  const repos = createRepositories(createTestDatabase(), clock);
  repos.apiaries.create({
    id: IDS.apiary,
    businessId: IDS.business,
    name: 'Yayla',
    climateProfileCode: PROFILE_CODE,
    latitude: null,
    longitude: null,
    locationSource: null,
    notes: null,
  });
  repos.hives.create({
    id: HIVE,
    businessId: IDS.business,
    apiaryId: IDS.apiary,
    number: 7,
    name: null,
    status: 'active',
    notes: null,
  });
  let next = 0;
  const service = createTaskMaterializerService({
    ...repos,
    createId: () => `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`,
    clock,
    rules,
    weather,
  });
  const ruleTasks = () => repos.tasks.listByBusiness(IDS.business);
  return { repos, service, ruleTasks };
}

describe('TaskMaterializerService', () => {
  afterEach(() => setErrorReporter(undefined));

  it('öneriden görev üretir; aynı veriyle ikinci çalıştırma hiçbir şey yazmaz', () => {
    const { service, ruleTasks } = setup([perHiveRule(() => ({}))]);

    expect(service.materializeApiary(yaylaApiary())).toEqual({
      created: 1,
      updated: 0,
      removed: 0,
      failures: [],
    });
    const [task] = ruleTasks();
    expect(task).toMatchObject({
      businessId: IDS.business,
      apiaryId: IDS.apiary,
      hiveId: HIVE,
      source: 'rule',
      ruleId: 'test-rule',
      dedupKey: `test-rule:hive:${HIVE}:2027`,
      title: 'calendar.rules.inspectionDue.title',
      dueOn: '2027-03-15',
      status: 'pending',
      kind: 'inspection',
      priority: 'normal',
      windowEndsOn: null,
      message: {
        title: { key: 'calendar.rules.inspectionDue.title', params: { hiveNumber: 7 } },
        reason: null,
      },
    });
    expect(taskSchema.safeParse(task).success).toBe(true);

    expect(service.materializeApiary(yaylaApiary())).toEqual({
      created: 0,
      updated: 0,
      removed: 0,
      failures: [],
    });
    expect(ruleTasks()).toHaveLength(1);
  });

  it('bekleyen görevi güncel öneriye getirir, önerisi kalmayanı kaldırır', () => {
    let overrides: Partial<RecommendationDraft> | null = {};
    const { service, ruleTasks } = setup([perHiveRule(() => overrides)]);
    service.materializeApiary(yaylaApiary());

    overrides = { dueOn: '2027-03-20', priority: 'high' };
    expect(service.materializeApiary(yaylaApiary())).toMatchObject({ updated: 1 });
    expect(ruleTasks()[0]).toMatchObject({ dueOn: '2027-03-20', priority: 'high' });

    overrides = null;
    expect(service.materializeApiary(yaylaApiary())).toMatchObject({ removed: 1 });
    expect(ruleTasks()).toEqual([]);
  });

  it('kullanıcının tamamladığı görevi değiştirmez ve yeniden üretmez; elle eklenen göreve dokunmaz', () => {
    let overrides: Partial<RecommendationDraft> | null = {};
    const { repos, service, ruleTasks } = setup([perHiveRule(() => overrides)]);
    service.materializeApiary(yaylaApiary());
    const [task] = ruleTasks();
    repos.tasks.update(task!.id, { status: 'done', completedAt: NOW });
    repos.tasks.create({
      id: IDS.record,
      businessId: IDS.business,
      apiaryId: IDS.apiary,
      hiveId: null,
      source: 'manual',
      ruleId: null,
      dedupKey: null,
      title: 'Ballık al',
      dueOn: '2027-03-12',
      status: 'pending',
      completedAt: null,
      snoozedUntil: null,
      notes: null,
      kind: null,
      priority: null,
      windowEndsOn: null,
      message: null,
    });

    overrides = { dueOn: '2027-03-25' };
    expect(service.materializeApiary(yaylaApiary())).toMatchObject({
      created: 0,
      updated: 0,
      removed: 0,
    });
    overrides = null;
    expect(service.materializeApiary(yaylaApiary())).toMatchObject({ removed: 0 });
    expect(ruleTasks().map((t) => [t.source, t.status, t.dueOn])).toEqual([
      ['manual', 'pending', '2027-03-12'],
      ['rule', 'done', '2027-03-15'],
    ]);
  });

  it('başka arılığın görevlerine dokunmaz; işletmenin bütün arılıklarını çalıştırır', () => {
    const { repos, service, ruleTasks } = setup([perHiveRule(() => ({}))]);
    repos.apiaries.create({ ...yaylaApiary(), id: IDS.apiary2, name: 'Ova' });
    repos.hives.create({
      id: IDS.hive,
      businessId: IDS.business,
      apiaryId: IDS.apiary2,
      number: 1,
      name: null,
      status: 'active',
      notes: null,
    });
    expect(service.materializeBusiness(IDS.business)).toMatchObject({ created: 2 });
    expect(service.materializeApiary(yaylaApiary())).toMatchObject({ removed: 0 });
    expect(
      ruleTasks()
        .map((t) => t.apiaryId)
        .sort(),
    ).toEqual([IDS.apiary, IDS.apiary2].sort());
  });

  it('hatalı kural diğerlerini durdurmaz; hata bildirilir ve sonuçta döner', () => {
    const reporter = jest.fn();
    setErrorReporter(reporter);
    const broken: Rule = {
      id: 'broken-rule',
      kind: 'general',
      evaluate: () => {
        throw new Error('bozuk');
      },
    };
    const { service, ruleTasks } = setup([broken, perHiveRule(() => ({}))]);
    const result = service.materializeApiary(yaylaApiary());
    expect(result).toMatchObject({
      created: 1,
      failures: [{ ruleId: 'broken-rule', reason: 'threw' }],
    });
    expect(ruleTasks()).toHaveLength(1);
    expect(reporter).toHaveBeenCalledWith(expect.any(Error), {
      layer: 'service',
      feature: 'calendar',
      operation: 'materializeApiary',
    });
  });

  it('referans önbelleğini şemadan geçirir; şemaya uymayan öğe bağlama girmez', () => {
    const seen: (string | null)[] = [];
    const probe: Rule = {
      id: 'probe-rule',
      kind: 'general',
      evaluate: (context) => {
        seen.push(context.reference.climateProfile?.data.name ?? null);
        return [];
      },
    };
    const { repos, service } = setup([probe]);
    service.materializeApiary(yaylaApiary());
    repos.referenceCache.save(
      CLIMATE_PROFILES_TABLE,
      1,
      [{ code: PROFILE_CODE, sortOrder: 1, data: { name: 'eksik' } }],
      NOW,
    );
    service.materializeApiary(yaylaApiary());
    const { code, data } = climateProfile();
    repos.referenceCache.save(CLIMATE_PROFILES_TABLE, 2, [{ code, sortOrder: 1, data }], NOW);
    service.materializeApiary(yaylaApiary());
    expect(seen).toEqual([null, null, 'Test profili']);
  });

  it('gerçek kural kaydıyla çalışır: üretilen görevler varlık şemasına uyar', () => {
    const { repos, service, ruleTasks } = setup();
    const { code, data } = climateProfile();
    repos.referenceCache.save(CLIMATE_PROFILES_TABLE, 1, [{ code, sortOrder: 1, data }], NOW);
    const result = service.materializeBusiness(IDS.business);
    expect(result.failures).toEqual([]);
    expect(result.created).toBeGreaterThan(0);
    for (const task of ruleTasks()) expect(taskSchema.safeParse(task).success).toBe(true);
    expect(ruleTasks().map((t) => t.ruleId)).toEqual(
      expect.arrayContaining(['spring-check', 'inspection-due']),
    );
    expect(service.materializeBusiness(IDS.business)).toMatchObject({ created: 0, updated: 0 });
  });

  it('arılığın hava sinyallerini bağlama verir; hava kuralı görev üretir', () => {
    const signalsFor = jest.fn((_apiaryId: string) => weatherSignals('2027-03-10', [RAINY_DAY]));
    const { repos, service, ruleTasks } = setup(undefined, { signalsFor });
    const { code, data } = climateProfile();
    repos.referenceCache.save(CLIMATE_PROFILES_TABLE, 1, [{ code, sortOrder: 1, data }], NOW);
    expect(service.materializeBusiness(IDS.business).failures).toEqual([]);
    expect(signalsFor).toHaveBeenCalledWith(IDS.apiary);
    expect(ruleTasks()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          ruleId: 'weather-postpone',
          hiveId: null,
          dueOn: '2027-03-11',
          kind: 'inspection',
        }),
      ]),
    );
    // Hava verilmezse hava kuralı görev üretmez.
    const withoutWeather = setup();
    withoutWeather.repos.referenceCache.save(
      CLIMATE_PROFILES_TABLE,
      1,
      [{ code, sortOrder: 1, data }],
      NOW,
    );
    withoutWeather.service.materializeBusiness(IDS.business);
    expect(withoutWeather.ruleTasks().map((t) => t.ruleId)).not.toContain('weather-postpone');
  });
});

function yaylaApiary() {
  return {
    id: IDS.apiary,
    businessId: IDS.business,
    name: 'Yayla',
    climateProfileCode: PROFILE_CODE,
    latitude: null,
    longitude: null,
    locationSource: null,
    notes: null,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
  };
}
