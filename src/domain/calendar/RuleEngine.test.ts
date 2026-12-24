import { createFixedClock } from '../../lib/clock';
import {
  dashboardHarvest as harvest,
  dashboardHive as hive,
  dashboardInspection as inspection,
  dashboardTreatment as treatment,
  hiveId,
} from '../../test-utils/apiary-dashboard-mock';
import { IDS, SYNC_META } from '../../test-utils/domain-fixtures';
import { climateProfile, nectarFlow, treatmentProduct } from '../../test-utils/rule-fixtures';
import type { Apiary } from '../entities/apiary';
import type { Feeding } from '../entities/feeding';
import type { Queen } from '../entities/queen';

import { buildDedupKey, type RecommendationDraft, type RecommendationKind } from './Recommendation';
import type { Rule } from './Rule';
import { createRuleContext, type HiveRuleContext, type RuleContextInput } from './RuleContext';
import { assertValidRules, createRuleEngine, evaluateRules } from './RuleEngine';
import { ruleRegistry } from './rules';

const NOW = '2027-03-15T10:00:00Z';
const DELETED = { deletedAt: '2027-03-01T08:00:00Z' };

function apiary(overrides: Partial<Apiary> = {}): Apiary {
  return {
    id: IDS.apiary,
    businessId: IDS.business,
    name: 'Yayla Arılığı',
    climateProfileCode: 'karadeniz_dogu',
    latitude: null,
    longitude: null,
    locationSource: null,
    notes: null,
    ...SYNC_META,
    ...overrides,
  };
}

function feeding(number: number, fedOn: string, overrides: Partial<Feeding> = {}): Feeding {
  return {
    id: `feeding-${number}-${fedOn}`,
    businessId: IDS.business,
    hiveId: hiveId(number),
    fedOn,
    feedType: 'sugar_syrup',
    amount: 2,
    unit: 'l',
    notes: null,
    ...SYNC_META,
    ...overrides,
  };
}

function queen(number: number, introducedOn: string, overrides: Partial<Queen> = {}): Queen {
  return {
    id: `queen-${number}-${introducedOn}`,
    businessId: IDS.business,
    hiveId: hiveId(number),
    birthYear: 2026,
    isMarked: true,
    origin: 'purchased',
    introducedOn,
    endedOn: null,
    endReason: null,
    notes: null,
    ...SYNC_META,
    ...overrides,
  };
}

const input = (overrides: Partial<RuleContextInput> = {}): RuleContextInput => ({
  apiary: apiary(),
  hives: [hive(1), hive(2)],
  ...overrides,
});

function fakeRule(
  id: string,
  evaluate: Rule['evaluate'],
  kind: RecommendationKind = 'inspection',
): Rule {
  return { id, kind, evaluate };
}

const draft = (overrides: Partial<RecommendationDraft> = {}): RecommendationDraft => ({
  hiveId: null,
  period: '2027',
  dueOn: '2027-03-20',
  priority: 'normal',
  title: { key: 'calendar.rules.test.title' },
  ...overrides,
});

const issuePaths = (issues: string[]) => issues.map((issue) => issue.split(':')[0]);

describe('createRuleContext', () => {
  it('bugünü saatten cihazın takvim günü olarak bir kez okur', () => {
    const context = createRuleContext(input(), createFixedClock(NOW));
    expect(context).toMatchObject({
      today: '2027-03-15',
      year: 2027,
      month: 3,
      now: '2027-03-15T10:00:00.000Z',
    });
  });

  it('yalnızca arılığın silinmemiş aktif kovanlarını numaraya göre alır', () => {
    const hives = [
      hive(3),
      hive(1),
      hive(2, { status: 'dead' }),
      hive(4, DELETED),
      hive(5, { apiaryId: IDS.apiary2 }),
    ];
    const context = createRuleContext(input({ hives }), createFixedClock(NOW));
    expect(context.hives.map(({ hive: h }) => h.number)).toEqual([1, 3]);
    expect(hives.map((h) => h.number)).toEqual([3, 1, 2, 4, 5]);
  });

  it('kayıtları kovanına göre en yeni önce gruplar; silinmiş ve dışarıdaki kayıtları atar', () => {
    const context = createRuleContext(
      input({
        hives: [hive(1), hive(2, { status: 'sold' }), hive(3)],
        inspections: [
          inspection(1, '2027-03-01T09:00:00Z'),
          inspection(1, '2027-03-10T09:00:00+03:00'),
          inspection(1, '2027-03-12T09:00:00Z', DELETED),
          inspection(2, '2027-03-11T09:00:00Z'),
          inspection(9, '2027-03-11T09:00:00Z'),
        ],
        treatments: [treatment(1, '2027-02-01'), treatment(1, '2027-03-01')],
        feedings: [feeding(3, '2027-03-02'), feeding(3, '2027-03-09'), feeding(3, '2027-03-05')],
        harvests: [harvest(1, '2026-07-01', 10), harvest(1, '2026-08-01', 5)],
      }),
      createFixedClock(NOW),
    );
    const [first, third] = context.hives as [HiveRuleContext, HiveRuleContext];
    expect(first.inspections.map((i) => i.inspectedAt)).toEqual([
      '2027-03-10T09:00:00+03:00',
      '2027-03-01T09:00:00Z',
    ]);
    expect(first.treatments.map((t) => t.startedOn)).toEqual(['2027-03-01', '2027-02-01']);
    expect(first.harvests.map((h) => h.harvestedOn)).toEqual(['2026-08-01', '2026-07-01']);
    expect(first.feedings).toEqual([]);
    expect(third.feedings.map((f) => f.fedOn)).toEqual(['2027-03-09', '2027-03-05', '2027-03-02']);
    expect(third.inspections).toEqual([]);
  });

  it('aynı zamandaki kayıtları kimliğe göre sıralar', () => {
    const context = createRuleContext(
      input({
        hives: [hive(1)],
        feedings: [
          feeding(1, '2027-03-09', { id: 'feeding-b' }),
          feeding(1, '2027-03-09', { id: 'feeding-a' }),
        ],
      }),
      createFixedClock(NOW),
    );
    expect(context.hives[0]!.feedings.map((f) => f.id)).toEqual(['feeding-a', 'feeding-b']);
  });

  it('şu anki kraliçe bitiş günü boş, en son verilen kayıttır', () => {
    const replaced = { endedOn: '2026-05-01', endReason: 'replaced' as const };
    const context = createRuleContext(
      input({
        queens: [
          queen(1, '2025-04-01', replaced),
          queen(1, '2026-05-01'),
          queen(1, '2026-06-01', DELETED),
        ],
      }),
      createFixedClock(NOW),
    );
    const [first, second] = context.hives as [HiveRuleContext, HiveRuleContext];
    expect(first.queen?.introducedOn).toBe('2026-05-01');
    expect(first.queens.map((q) => q.introducedOn)).toEqual(['2026-05-01', '2025-04-01']);
    expect(second.queen).toBeNull();
    expect(second.queens).toEqual([]);
  });

  it('kraliçe kaydı hep bitmişse şu anki kraliçe yoktur', () => {
    const died = { endedOn: '2027-02-01', endReason: 'died' as const };
    const context = createRuleContext(
      input({ queens: [queen(1, '2026-05-01', died)] }),
      createFixedClock(NOW),
    );
    expect(context.hives[0]!.queen).toBeNull();
    expect(context.hives[0]!.queens).toHaveLength(1);
  });

  it('iklim profilini arılığın koduyla seçer; referans yoksa boş verir', () => {
    const reference = {
      climateProfiles: [climateProfile({}, 'ege'), climateProfile({}, 'karadeniz_dogu')],
      nectarFlows: [nectarFlow('kestane_karadeniz')],
      treatmentProducts: [treatmentProduct('bayvarol')],
    };
    const clock = createFixedClock(NOW);
    expect(createRuleContext(input({ reference }), clock).reference).toEqual({
      climateProfile: climateProfile({}, 'karadeniz_dogu'),
      nectarFlows: [nectarFlow('kestane_karadeniz')],
      treatmentProducts: [treatmentProduct('bayvarol')],
    });
    const noCode = input({ apiary: apiary({ climateProfileCode: null }), reference });
    expect(createRuleContext(noCode, clock).reference.climateProfile).toBeNull();
    const unknown = input({ apiary: apiary({ climateProfileCode: 'yok' }), reference });
    expect(createRuleContext(unknown, clock).reference.climateProfile).toBeNull();
    expect(createRuleContext(input(), clock).reference).toEqual({
      climateProfile: null,
      nectarFlows: [],
      treatmentProducts: [],
    });
  });

  it('bağlamı dondurur', () => {
    const context = createRuleContext(
      input({ inspections: [inspection(1, '2027-03-01T09:00:00Z')] }),
      createFixedClock(NOW),
    );
    const [first, second] = context.hives as [HiveRuleContext, HiveRuleContext];
    for (const part of [
      context,
      context.hives,
      context.reference,
      context.reference.nectarFlows,
      first,
      first.inspections,
      second.inspections,
    ]) {
      expect(Object.isFrozen(part)).toBe(true);
    }
  });
});

describe('createRuleEngine', () => {
  it('kural yoksa öneri ve hata yoktur', () => {
    const result = createRuleEngine([], createFixedClock(NOW)).run(input());
    expect(result).toEqual({ today: '2027-03-15', recommendations: [], failures: [] });
  });

  it('taslağı kural kimliği, tür, arılık ve tekilleştirme anahtarıyla tamamlar', () => {
    const rule = fakeRule('spring-check', () => [draft()], 'inspection');
    const { recommendations } = createRuleEngine([rule], createFixedClock(NOW)).run(input());
    expect(recommendations).toEqual([
      {
        ruleId: 'spring-check',
        kind: 'inspection',
        apiaryId: IDS.apiary,
        hiveId: null,
        period: '2027',
        dedupKey: `spring-check:apiary:${IDS.apiary}:2027`,
        dueOn: '2027-03-20',
        windowEndsOn: null,
        priority: 'normal',
        title: { key: 'calendar.rules.test.title', params: {} },
        reason: null,
      },
    ]);
  });

  it('kovan önerisinde anahtara kovanı yazar, pencereyi ve gerekçeyi taşır', () => {
    const rule = fakeRule(
      'varroa-check',
      ({ hives }) =>
        hives.map(({ hive: h }) =>
          draft({
            hiveId: h.id,
            period: '2027-03',
            windowEndsOn: '2027-03-31',
            priority: 'high',
            title: { key: 'calendar.rules.varroaCheck.title', params: { hive: h.number } },
            reason: { key: 'calendar.rules.varroaCheck.reason', params: { rate: '4,2' } },
          }),
        ),
      'treatment',
    );
    const { recommendations } = createRuleEngine([rule], createFixedClock(NOW)).run(input());
    expect(recommendations.map((r) => r.dedupKey)).toEqual([
      'varroa-check:hive:hive-1:2027-03',
      'varroa-check:hive:hive-2:2027-03',
    ]);
    expect(recommendations[0]).toMatchObject({
      kind: 'treatment',
      apiaryId: IDS.apiary,
      hiveId: 'hive-1',
      windowEndsOn: '2027-03-31',
      title: { params: { hive: 1 } },
      reason: { key: 'calendar.rules.varroaCheck.reason', params: { rate: '4,2' } },
    });
  });

  it('önerileri güne, önceliğe ve anahtara göre sıralar; kayıt sırası sonucu değiştirmez', () => {
    const rules = [
      fakeRule('b-rule', () => [
        draft({ period: 'p1', dueOn: '2027-03-20', priority: 'low' }),
        draft({ period: 'p2', dueOn: '2027-03-18' }),
      ]),
      fakeRule('a-rule', () => [
        draft({ period: 'p1', dueOn: '2027-03-20', priority: 'high' }),
        draft({ period: 'p2', dueOn: '2027-03-20', priority: 'low' }),
        draft({ period: 'p3', dueOn: '2027-03-20' }),
      ]),
    ];
    const clock = createFixedClock(NOW);
    const forward = createRuleEngine(rules, clock).run(input()).recommendations;
    const backward = createRuleEngine([...rules].reverse(), clock).run(input()).recommendations;
    const order = forward.map((r) => `${r.ruleId}/${r.period}`);
    expect(order).toEqual(['b-rule/p2', 'a-rule/p1', 'a-rule/p3', 'a-rule/p2', 'b-rule/p1']);
    expect(backward).toEqual(forward);
  });

  it('aynı anahtardan yalnızca en erken ve en öncelikli öneriyi tutar', () => {
    const rule = fakeRule('repeat', () => [
      draft({ dueOn: '2027-03-25', priority: 'high' }),
      draft({ dueOn: '2027-03-20', priority: 'low' }),
      draft({ dueOn: '2027-03-20', priority: 'normal' }),
      draft({ period: '2028', dueOn: '2028-03-20' }),
    ]);
    const { recommendations } = createRuleEngine([rule], createFixedClock(NOW)).run(input());
    expect(recommendations.map((r) => [r.period, r.dueOn, r.priority])).toEqual([
      ['2027', '2027-03-20', 'normal'],
      ['2028', '2028-03-20', 'normal'],
    ]);
  });

  it('fırlatan kuralın hatasını toplar, diğer kurallar çalışmaya devam eder', () => {
    const boom = new Error('boom');
    const rules = [
      fakeRule('broken', () => {
        throw boom;
      }),
      fakeRule('healthy', () => [draft()]),
    ];
    const result = createRuleEngine(rules, createFixedClock(NOW)).run(input());
    expect(result.failures).toEqual([{ ruleId: 'broken', reason: 'threw', error: boom }]);
    expect(result.recommendations.map((r) => r.ruleId)).toEqual(['healthy']);
  });

  it('geçersiz taslakları atar, aynı kuralın geçerli taslaklarını tutar', () => {
    const rule = fakeRule('mixed', () => [
      draft({ period: 'ok' }),
      draft({ dueOn: '2027-02-30' }),
      draft({ windowEndsOn: '2027-03-19' }),
      draft({ title: { key: 'Kovanı kontrol et' } }),
      draft({ period: 'a:b' }),
      draft({ hiveId: 'hive-9' }),
      draft({ hiveId: hiveId(3) }),
      { ...draft(), priority: undefined } as unknown as RecommendationDraft,
      draft({ title: { key: 'calendar.x', params: { n: Number.NaN } } }),
    ]);
    const hives = [hive(1), hive(3, { status: 'dead' })];
    const result = createRuleEngine([rule], createFixedClock(NOW)).run(input({ hives }));
    expect(result.recommendations.map((r) => r.period)).toEqual(['ok']);
    expect(
      result.failures.map((failure) => {
        if (failure.reason !== 'invalidOutput') throw new Error('beklenmeyen hata türü');
        return [failure.ruleId, failure.index, issuePaths(failure.issues)];
      }),
    ).toEqual([
      ['mixed', 1, ['dueOn']],
      ['mixed', 2, ['windowEndsOn']],
      ['mixed', 3, ['title.key']],
      ['mixed', 4, ['period']],
      ['mixed', 5, ['hiveId']],
      ['mixed', 6, ['hiveId']],
      ['mixed', 7, ['priority']],
      ['mixed', 8, ['title.params.n']],
    ]);
  });

  it('dizi döndürmeyen kuralı geçersiz çıktı sayar', () => {
    const rules = [
      fakeRule('nothing', () => undefined as unknown as RecommendationDraft[]),
      fakeRule('async', (() => Promise.resolve([draft()])) as unknown as Rule['evaluate']),
    ];
    const { failures } = createRuleEngine(rules, createFixedClock(NOW)).run(input());
    expect(failures).toEqual([
      {
        ruleId: 'nothing',
        reason: 'invalidOutput',
        index: null,
        issues: ['Kural dizi döndürmedi'],
      },
      { ruleId: 'async', reason: 'invalidOutput', index: null, issues: ['Kural dizi döndürmedi'] },
    ]);
  });

  it('bağlamı değiştirmeye çalışan kural yalıtılır, sonraki kural bağlamı bozulmamış görür', () => {
    const seen: number[][] = [];
    const rules = [
      fakeRule('mutator', (context) => {
        (context.hives as HiveRuleContext[]).reverse();
        return [];
      }),
      fakeRule('observer', (context) => {
        seen.push(context.hives.map(({ hive: h }) => h.number));
        return [];
      }),
    ];
    const { failures } = createRuleEngine(rules, createFixedClock(NOW)).run(input());
    expect(failures).toEqual([
      { ruleId: 'mutator', reason: 'threw', error: expect.any(TypeError) },
    ]);
    expect(seen).toEqual([[1, 2]]);
  });

  it('aynı saat ve kayıtlarla aynı sonucu verir; saati her çalıştırmada yeniden okur', () => {
    const clock = createFixedClock(NOW);
    const rule = fakeRule('today', ({ today }) => [draft({ period: today, dueOn: today })]);
    const engine = createRuleEngine([rule], clock);
    const first = engine.run(input());
    expect(engine.run(input())).toEqual(first);
    clock.advance(24 * 60 * 60 * 1000);
    const next = engine.run(input());
    expect(next.today).toBe('2027-03-16');
    expect(next.recommendations[0]?.dueOn).toBe('2027-03-16');
  });

  it('kural kimliklerini kayıt sırasıyla verir; kaydı kurulduktan sonra değişmez', () => {
    const rules = [fakeRule('b-rule', () => []), fakeRule('a-rule', () => [draft()])];
    const engine = createRuleEngine(rules, createFixedClock(NOW));
    rules.pop();
    expect(engine.ruleIds).toEqual(['b-rule', 'a-rule']);
    expect(engine.run(input()).recommendations).toHaveLength(1);
  });

  it('geçersiz kayıtta kurulmaz', () => {
    const clock = createFixedClock(NOW);
    const ok = fakeRule('ok', () => []);
    expect(() => createRuleEngine([ok, fakeRule('ok', () => [])], clock)).toThrow(
      /tekrarlanan kimlik "ok"/,
    );
    expect(() => createRuleEngine([fakeRule('SpringCheck', () => [])], clock)).toThrow(
      /geçersiz kimlik "SpringCheck"/,
    );
    const badKind = fakeRule('bad-kind', () => [], 'nope' as RecommendationKind);
    expect(() => createRuleEngine([badKind], clock)).toThrow(/"bad-kind" kuralının türü/);
    const context = createRuleContext(input(), clock);
    expect(() => evaluateRules([ok, ok], context)).toThrow(/Kural kaydı geçersiz/);
  });
});

describe('ruleRegistry', () => {
  it('geçerli bir kayıttır ve motor onunla hatasız çalışır', () => {
    expect(() => assertValidRules(ruleRegistry)).not.toThrow();
    const result = createRuleEngine(ruleRegistry, createFixedClock(NOW)).run(
      input({ inspections: [inspection(1, '2027-03-01T09:00:00Z')] }),
    );
    expect(result.failures).toEqual([]);
  });
});

describe('buildDedupKey', () => {
  it('kapsamı arılık ya da kovan olarak yazar ve görev alanına sığar', () => {
    expect(buildDedupKey({ ruleId: 'r', apiaryId: 'a', hiveId: null, period: '2027' })).toBe(
      'r:apiary:a:2027',
    );
    const longest = buildDedupKey({
      ruleId: 'r'.repeat(50),
      apiaryId: IDS.apiary,
      hiveId: IDS.hive,
      period: '9'.repeat(50),
    });
    expect(longest.length).toBeLessThanOrEqual(200);
    expect(longest).toBe(`${'r'.repeat(50)}:hive:${IDS.hive}:${'9'.repeat(50)}`);
  });
});
