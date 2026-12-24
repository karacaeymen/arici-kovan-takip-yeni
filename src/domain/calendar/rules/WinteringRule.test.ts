import { createFixedClock } from '../../../lib/clock';
import {
  apiary,
  climateProfile,
  evaluateAt,
  hive,
  ruleInput,
} from '../../../test-utils/rule-fixtures';
import { recommendationDraftSchema } from '../Recommendation';
import { createRuleEngine } from '../RuleEngine';

import { winteringRule } from './WinteringRule';

// Test profili: kışlatma Kasım (pencere 1–30 Kasım, 18 Ekim'den görünür).
const NOW = '2027-11-05T12:00:00Z';
const HIVES = { hives: [hive(1), hive(2)] };
const NO_PROFILE = { apiary: apiary({ climateProfileCode: null }), reference: {} };
const withProfile = (data: Parameters<typeof climateProfile>[0]) => ({
  ...HIVES,
  reference: { climateProfiles: [climateProfile(data)] },
});

describe('winteringRule', () => {
  it('kışlatma ayında kovanların kışa hazırlanmasını önerir', () => {
    expect(evaluateAt(winteringRule, NOW, HIVES)).toEqual([
      {
        hiveId: null,
        period: '2027',
        dueOn: '2027-11-01',
        windowEndsOn: '2027-11-30',
        priority: 'normal',
        title: { key: 'calendar.rules.wintering.title' },
        reason: {
          key: 'calendar.rules.wintering.fromProfile',
          params: { profile: 'Test profili' },
        },
      },
    ]);
  });

  it('ayın 14 gün öncesinden ayın son gününe kadar görünür', () => {
    expect(evaluateAt(winteringRule, '2027-10-17T12:00:00Z', HIVES)).toEqual([]);
    expect(evaluateAt(winteringRule, '2027-10-18T12:00:00Z', HIVES)).toHaveLength(1);
    expect(evaluateAt(winteringRule, '2027-11-30T12:00:00Z', HIVES)).toHaveLength(1);
    expect(evaluateAt(winteringRule, '2027-12-01T12:00:00Z', HIVES)).toEqual([]);
  });

  it('profil yoksa ülke geneli Kasım ayını kullanır', () => {
    expect(evaluateAt(winteringRule, NOW, { ...HIVES, ...NO_PROFILE })).toEqual([
      expect.objectContaining({
        dueOn: '2027-11-01',
        reason: { key: 'calendar.rules.wintering.nationwide' },
      }),
    ]);
  });

  it('profilde kışlatma ayı boşsa sonbahar bakımından iki ay sonrasını türetir', () => {
    const input = withProfile({ autumnCareStartMonth: 10, winteringStartMonth: null });
    expect(evaluateAt(winteringRule, NOW, input)).toEqual([]);
    expect(evaluateAt(winteringRule, '2027-12-10T12:00:00Z', input)).toEqual([
      expect.objectContaining({
        dueOn: '2027-12-01',
        windowEndsOn: '2027-12-31',
        reason: { key: 'calendar.rules.wintering.derived', params: { profile: 'Test profili' } },
      }),
    ]);
  });

  it('Ocak’taki kışlatma Aralık sonunda ertesi yılın dönemiyle görünür', () => {
    const input = withProfile({ winteringStartMonth: 1 });
    expect(evaluateAt(winteringRule, '2027-12-20T12:00:00Z', input)).toEqual([
      expect.objectContaining({ period: '2028', dueOn: '2028-01-01', windowEndsOn: '2028-01-31' }),
    ]);
  });

  it('dönem günden güne değişmez; aynı tekilleştirme anahtarını verir', () => {
    const input = ruleInput(HIVES);
    const keys = ['2027-10-20T12:00:00Z', '2027-11-28T12:00:00Z'].map(
      (now) =>
        createRuleEngine([winteringRule], createFixedClock(now))
          .run(input)
          .recommendations.map((r) => r.dedupKey)[0],
    );
    expect(keys[0]).toBeDefined();
    expect(keys[0]).toBe(keys[1]);
  });

  it('aktif kovan yoksa önermez', () => {
    expect(evaluateAt(winteringRule, NOW)).toEqual([]);
    expect(evaluateAt(winteringRule, NOW, { hives: [hive(1, { status: 'merged' })] })).toEqual([]);
  });

  it('kovansız ve referanssız bağlamda boş döner', () => {
    expect(evaluateAt(winteringRule, NOW, NO_PROFILE)).toEqual([]);
  });

  it('taslaklar şemaya uyar ve motorda hatasız çalışır', () => {
    for (const draft of evaluateAt(winteringRule, NOW, HIVES)) {
      expect(recommendationDraftSchema.safeParse(draft).success).toBe(true);
    }
    const result = createRuleEngine([winteringRule], createFixedClock(NOW)).run(ruleInput(HIVES));
    expect(result.failures).toEqual([]);
    expect(result.recommendations).toEqual([
      expect.objectContaining({ ruleId: 'wintering-prep', kind: 'wintering' }),
    ]);
  });
});
