import { createFixedClock } from '../../../lib/clock';
import {
  apiary,
  climateProfile,
  evaluateAt,
  hive,
  inspection,
  ruleInput,
} from '../../../test-utils/rule-fixtures';
import { recommendationDraftSchema } from '../Recommendation';
import { createRuleEngine } from '../RuleEngine';

import { springCheckRule } from './SpringCheckRule';

// Test profili: ilk denetim Mart (pencere 1–31 Mart, 15 Şubat'tan görünür).
const NOW = '2027-03-10T12:00:00Z';
const HIVES = { hives: [hive(1), hive(2)] };
const NO_PROFILE = { apiary: apiary({ climateProfileCode: null }), reference: {} };

describe('springCheckRule', () => {
  it('ilk denetim ayında arılığa ilkbahar kontrolü önerir', () => {
    expect(evaluateAt(springCheckRule, NOW, HIVES)).toEqual([
      {
        hiveId: null,
        period: '2027',
        dueOn: '2027-03-01',
        windowEndsOn: '2027-03-31',
        priority: 'normal',
        title: { key: 'calendar.rules.springCheck.title' },
        reason: {
          key: 'calendar.rules.springCheck.fromProfile',
          params: { profile: 'Test profili' },
        },
      },
    ]);
  });

  it('ayın 14 gün öncesinden ayın son gününe kadar görünür', () => {
    expect(evaluateAt(springCheckRule, '2027-02-14T12:00:00Z', HIVES)).toEqual([]);
    expect(evaluateAt(springCheckRule, '2027-02-15T12:00:00Z', HIVES)).toHaveLength(1);
    expect(evaluateAt(springCheckRule, '2027-03-31T12:00:00Z', HIVES)).toHaveLength(1);
    expect(evaluateAt(springCheckRule, '2027-04-01T12:00:00Z', HIVES)).toEqual([]);
    expect(evaluateAt(springCheckRule, '2027-08-01T12:00:00Z', HIVES)).toEqual([]);
  });

  it('profil yoksa ülke geneli Nisan ayını kullanır', () => {
    const input = { ...HIVES, ...NO_PROFILE };
    expect(evaluateAt(springCheckRule, NOW, input)).toEqual([]);
    expect(evaluateAt(springCheckRule, '2027-04-10T12:00:00Z', input)).toEqual([
      expect.objectContaining({
        dueOn: '2027-04-01',
        windowEndsOn: '2027-04-30',
        reason: { key: 'calendar.rules.springCheck.nationwide' },
      }),
    ]);
  });

  it('profilde ilk denetim ayı boşsa kritik ilkbaharın ertesi ayını kullanır', () => {
    const profile = climateProfile({
      firstInspectionMonth: null,
      criticalSpringMonths: [{ from: 1, to: 3 }],
    });
    const [draft] = evaluateAt(springCheckRule, '2027-04-10T12:00:00Z', {
      ...HIVES,
      reference: { climateProfiles: [profile] },
    });
    expect(draft).toMatchObject({
      dueOn: '2027-04-01',
      reason: { key: 'calendar.rules.springCheck.fromProfile' },
    });
  });

  it('Ocak ayındaki ilk denetim Aralık sonunda ertesi yılın dönemiyle görünür', () => {
    const input = {
      ...HIVES,
      reference: { climateProfiles: [climateProfile({ firstInspectionMonth: 1 })] },
    };
    expect(evaluateAt(springCheckRule, '2026-12-17T12:00:00Z', input)).toEqual([]);
    expect(evaluateAt(springCheckRule, '2026-12-18T12:00:00Z', input)).toEqual([
      expect.objectContaining({ period: '2027', dueOn: '2027-01-01', windowEndsOn: '2027-01-31' }),
    ]);
  });

  it('dönem günden güne değişmez; aynı tekilleştirme anahtarını verir', () => {
    const input = ruleInput(HIVES);
    const keys = ['2027-02-20T12:00:00Z', '2027-03-25T12:00:00Z'].map((now) => {
      const { recommendations } = createRuleEngine([springCheckRule], createFixedClock(now)).run(
        input,
      );
      return recommendations.map((r) => r.dedupKey);
    });
    expect(keys[0]).toHaveLength(1);
    expect(keys[0]).toEqual(keys[1]);
  });

  it('her kovan ayın ilk gününden sonra denetlendiyse önermez', () => {
    const inspections = [
      inspection(1, '2027-03-01T10:00:00Z'),
      inspection(2, '2027-03-05T10:00:00Z'),
      inspection(2, '2027-02-20T10:00:00Z'),
    ];
    expect(evaluateAt(springCheckRule, NOW, { ...HIVES, inspections })).toEqual([]);
  });

  it('bir kovan bile denetlenmediyse ya da ay başlamadan denetlendiyse önerir', () => {
    const notYet = [inspection(1, '2027-03-02T10:00:00Z')];
    expect(evaluateAt(springCheckRule, NOW, { ...HIVES, inspections: notYet })).toHaveLength(1);
    const early = [inspection(1, '2027-03-02T10:00:00Z'), inspection(2, '2027-02-27T10:00:00Z')];
    expect(evaluateAt(springCheckRule, NOW, { ...HIVES, inspections: early })).toHaveLength(1);
  });

  it('aktif kovan yoksa önermez', () => {
    expect(evaluateAt(springCheckRule, NOW)).toEqual([]);
    expect(evaluateAt(springCheckRule, NOW, { hives: [hive(1, { status: 'sold' })] })).toEqual([]);
  });

  it('kovansız ve referanssız bağlamda boş döner', () => {
    expect(evaluateAt(springCheckRule, NOW, NO_PROFILE)).toEqual([]);
  });

  it('taslaklar şemaya uyar ve motorda hatasız çalışır', () => {
    for (const draft of evaluateAt(springCheckRule, NOW, HIVES)) {
      expect(recommendationDraftSchema.safeParse(draft).success).toBe(true);
    }
    const result = createRuleEngine([springCheckRule], createFixedClock(NOW)).run(ruleInput(HIVES));
    expect(result.failures).toEqual([]);
    expect(result.recommendations).toEqual([
      expect.objectContaining({
        ruleId: 'spring-check',
        kind: 'inspection',
        reason: expect.anything(),
      }),
    ]);
  });
});
