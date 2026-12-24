import { createFixedClock } from '../../../lib/clock';
import {
  apiary,
  climateProfile,
  evaluateAt,
  feeding,
  hive,
  ruleInput,
} from '../../../test-utils/rule-fixtures';
import { recommendationDraftSchema } from '../Recommendation';
import { createRuleEngine } from '../RuleEngine';

import { springFeedingRule } from './SpringFeedingRule';

// Test profili: kritik ilkbahar Ocak–Şubat (pencere 1 Ocak – 28 Şubat, 18 Aralık'tan görünür).
const NOW = '2027-01-20T12:00:00Z';
const HIVES = { hives: [hive(1), hive(2)] };
const NO_PROFILE = { apiary: apiary({ climateProfileCode: null }), reference: {} };
const withProfile = (data: Parameters<typeof climateProfile>[0]) => ({
  ...HIVES,
  reference: { climateProfiles: [climateProfile(data)] },
});

describe('springFeedingRule', () => {
  it('kritik ilkbaharda kek stoğunun dışarıdan kontrolünü önerir', () => {
    expect(evaluateAt(springFeedingRule, NOW, HIVES)).toEqual([
      {
        hiveId: null,
        period: '2027-1',
        dueOn: '2027-01-01',
        windowEndsOn: '2027-02-28',
        priority: 'normal',
        title: { key: 'calendar.rules.springFeeding.title' },
        reason: {
          key: 'calendar.rules.springFeeding.fromProfile',
          params: { profile: 'Test profili' },
        },
      },
    ]);
  });

  it('dönemden 14 gün önce görünür, dönemin son günü biter', () => {
    expect(evaluateAt(springFeedingRule, '2026-12-17T12:00:00Z', HIVES)).toEqual([]);
    expect(evaluateAt(springFeedingRule, '2026-12-18T12:00:00Z', HIVES)).toEqual([
      expect.objectContaining({ period: '2027-1', dueOn: '2027-01-01' }),
    ]);
    expect(evaluateAt(springFeedingRule, '2027-02-28T12:00:00Z', HIVES)).toHaveLength(1);
    expect(evaluateAt(springFeedingRule, '2027-03-01T12:00:00Z', HIVES)).toEqual([]);
    expect(evaluateAt(springFeedingRule, '2027-07-01T12:00:00Z', HIVES)).toEqual([]);
  });

  it('profil yoksa ya da dönem boşsa ülke geneli Ocak–Mart dönemini kullanır', () => {
    const [nationwide] = evaluateAt(springFeedingRule, '2027-03-31T12:00:00Z', {
      ...HIVES,
      ...NO_PROFILE,
    });
    expect(nationwide).toMatchObject({
      period: '2027-1',
      windowEndsOn: '2027-03-31',
      reason: { key: 'calendar.rules.springFeeding.nationwide' },
    });
    const [empty] = evaluateAt(springFeedingRule, NOW, withProfile({ criticalSpringMonths: [] }));
    expect(empty).toMatchObject({
      windowEndsOn: '2027-03-31',
      reason: { key: 'calendar.rules.springFeeding.fromProfile' },
    });
  });

  it('her aralık ayrı öneridir; yıl sonunu aşan aralık ertesi yıl biter', () => {
    const input = withProfile({
      criticalSpringMonths: [
        { from: 12, to: 1 },
        { from: 3, to: 3 },
      ],
    });
    expect(evaluateAt(springFeedingRule, '2027-01-10T12:00:00Z', input)).toEqual([
      expect.objectContaining({
        period: '2026-12',
        dueOn: '2026-12-01',
        windowEndsOn: '2027-01-31',
      }),
    ]);
    expect(evaluateAt(springFeedingRule, '2027-02-20T12:00:00Z', input)).toEqual([
      expect.objectContaining({
        period: '2027-3',
        dueOn: '2027-03-01',
        windowEndsOn: '2027-03-31',
      }),
    ]);
    const adjacent = withProfile({
      criticalSpringMonths: [
        { from: 1, to: 1 },
        { from: 2, to: 3 },
      ],
    });
    const periods = evaluateAt(springFeedingRule, '2027-01-25T12:00:00Z', adjacent).map(
      (d) => d.period,
    );
    expect(periods).toEqual(['2027-1', '2027-2']);
  });

  it('dönem günden güne değişmez; aynı tekilleştirme anahtarını verir', () => {
    const input = ruleInput(HIVES);
    const keys = ['2026-12-20T12:00:00Z', '2027-02-10T12:00:00Z'].map(
      (now) =>
        createRuleEngine([springFeedingRule], createFixedClock(now))
          .run(input)
          .recommendations.map((r) => r.dedupKey)[0],
    );
    expect(keys[0]).toBeDefined();
    expect(keys[0]).toBe(keys[1]);
  });

  it('her kovana dönem başladıktan sonra besleme yapıldıysa önermez', () => {
    const feedings = [
      feeding(1, '2027-01-01', { feedType: 'fondant' }),
      feeding(2, '2027-01-15', { feedType: 'fondant' }),
    ];
    expect(evaluateAt(springFeedingRule, NOW, { ...HIVES, feedings })).toEqual([]);
  });

  it('bir kovana besleme yapılmadıysa ya da dönemden önce yapıldıysa önerir', () => {
    const one = [feeding(1, '2027-01-05')];
    expect(evaluateAt(springFeedingRule, NOW, { ...HIVES, feedings: one })).toHaveLength(1);
    const early = [feeding(1, '2027-01-05'), feeding(2, '2026-12-31')];
    expect(evaluateAt(springFeedingRule, NOW, { ...HIVES, feedings: early })).toHaveLength(1);
  });

  it('aktif kovan yoksa önermez', () => {
    expect(evaluateAt(springFeedingRule, NOW)).toEqual([]);
    expect(evaluateAt(springFeedingRule, NOW, { hives: [hive(1, { status: 'dead' })] })).toEqual(
      [],
    );
  });

  it('kovansız ve referanssız bağlamda boş döner', () => {
    expect(evaluateAt(springFeedingRule, NOW, NO_PROFILE)).toEqual([]);
  });

  it('taslaklar şemaya uyar ve motorda hatasız çalışır', () => {
    for (const draft of evaluateAt(springFeedingRule, NOW, HIVES)) {
      expect(recommendationDraftSchema.safeParse(draft).success).toBe(true);
    }
    const result = createRuleEngine([springFeedingRule], createFixedClock(NOW)).run(
      ruleInput(HIVES),
    );
    expect(result.failures).toEqual([]);
    expect(result.recommendations).toEqual([
      expect.objectContaining({ ruleId: 'spring-feeding-check', kind: 'feeding' }),
    ]);
  });
});
