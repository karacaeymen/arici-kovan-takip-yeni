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

import { autumnFeedingRule } from './AutumnFeedingRule';

// Test profili: ana akım Haziran–Temmuz, sonbahar bakımı Eylül, kışlatma Kasım
// (pencere 1 Eylül – 31 Ekim, 18 Ağustos'tan görünür).
const NOW = '2027-09-10T12:00:00Z';
const HIVES = { hives: [hive(1), hive(2)] };
const NO_PROFILE = { apiary: apiary({ climateProfileCode: null }), reference: {} };
const withProfile = (data: Parameters<typeof climateProfile>[0]) => ({
  ...HIVES,
  reference: { climateProfiles: [climateProfile(data)] },
});

describe('autumnFeedingRule', () => {
  it('sonbahar bakımından kışlatmaya kadar kışlık yem kontrolünü önerir', () => {
    expect(evaluateAt(autumnFeedingRule, NOW, HIVES)).toEqual([
      {
        hiveId: null,
        period: '2027',
        dueOn: '2027-09-01',
        windowEndsOn: '2027-10-31',
        priority: 'normal',
        title: { key: 'calendar.rules.autumnFeeding.title' },
        reason: {
          key: 'calendar.rules.autumnFeeding.fromProfile',
          params: { profile: 'Test profili' },
        },
      },
    ]);
  });

  it('pencereden 14 gün önce görünür, kışlatmadan önceki ayın son günü biter', () => {
    expect(evaluateAt(autumnFeedingRule, '2027-08-17T12:00:00Z', HIVES)).toEqual([]);
    expect(evaluateAt(autumnFeedingRule, '2027-08-18T12:00:00Z', HIVES)).toHaveLength(1);
    expect(evaluateAt(autumnFeedingRule, '2027-10-31T12:00:00Z', HIVES)).toHaveLength(1);
    expect(evaluateAt(autumnFeedingRule, '2027-11-01T12:00:00Z', HIVES)).toEqual([]);
  });

  it('profil yoksa ülke geneli Eylül–Ekim penceresini kullanır', () => {
    expect(evaluateAt(autumnFeedingRule, NOW, { ...HIVES, ...NO_PROFILE })).toEqual([
      expect.objectContaining({
        dueOn: '2027-09-01',
        windowEndsOn: '2027-10-31',
        reason: { key: 'calendar.rules.autumnFeeding.nationwide' },
      }),
    ]);
  });

  it('kışlatma ertesi aysa ya da aynı aysa pencere yalnızca sonbahar ayıdır', () => {
    for (const winteringStartMonth of [11, 10]) {
      const input = withProfile({ autumnCareStartMonth: 10, winteringStartMonth });
      expect(evaluateAt(autumnFeedingRule, '2027-10-05T12:00:00Z', input)).toEqual([
        expect.objectContaining({ dueOn: '2027-10-01', windowEndsOn: '2027-10-31' }),
      ]);
    }
  });

  it('ana akım ayındayken önermez; akım bitince görünür', () => {
    const input = withProfile({ mainFlowMonths: [{ from: 6, to: 8 }] });
    expect(evaluateAt(autumnFeedingRule, '2027-08-25T12:00:00Z', input)).toEqual([]);
    expect(evaluateAt(autumnFeedingRule, '2027-09-01T12:00:00Z', input)).toHaveLength(1);
  });

  it('akım Kasım’da biterse Aralık–Ocak penceresi Aralık’ın yılıyla önerilir', () => {
    const input = withProfile({
      mainFlowMonths: [{ from: 8, to: 11 }],
      autumnCareStartMonth: null,
      winteringStartMonth: null,
    });
    expect(evaluateAt(autumnFeedingRule, '2027-11-20T12:00:00Z', input)).toEqual([]);
    const window = { period: '2027', dueOn: '2027-12-01', windowEndsOn: '2028-01-31' };
    expect(evaluateAt(autumnFeedingRule, '2027-12-01T12:00:00Z', input)).toEqual([
      expect.objectContaining(window),
    ]);
    expect(evaluateAt(autumnFeedingRule, '2028-01-31T12:00:00Z', input)).toEqual([
      expect.objectContaining(window),
    ]);
    expect(evaluateAt(autumnFeedingRule, '2028-02-01T12:00:00Z', input)).toEqual([]);
  });

  it('dönem günden güne değişmez; aynı tekilleştirme anahtarını verir', () => {
    const input = ruleInput(HIVES);
    const keys = ['2027-08-20T12:00:00Z', '2027-10-15T12:00:00Z'].map(
      (now) =>
        createRuleEngine([autumnFeedingRule], createFixedClock(now))
          .run(input)
          .recommendations.map((r) => r.dedupKey)[0],
    );
    expect(keys[0]).toBeDefined();
    expect(keys[0]).toBe(keys[1]);
  });

  it('her kovana pencere başladıktan sonra besleme yapıldıysa önermez', () => {
    const feedings = [feeding(1, '2027-09-01'), feeding(2, '2027-09-08'), feeding(2, '2027-07-01')];
    expect(evaluateAt(autumnFeedingRule, NOW, { ...HIVES, feedings })).toEqual([]);
  });

  it('bir kovana besleme yapılmadıysa ya da pencereden önce yapıldıysa önerir', () => {
    const one = [feeding(1, '2027-09-02')];
    expect(evaluateAt(autumnFeedingRule, NOW, { ...HIVES, feedings: one })).toHaveLength(1);
    const early = [feeding(1, '2027-09-02'), feeding(2, '2027-08-31')];
    expect(evaluateAt(autumnFeedingRule, NOW, { ...HIVES, feedings: early })).toHaveLength(1);
  });

  it('aktif kovan yoksa önermez', () => {
    expect(evaluateAt(autumnFeedingRule, NOW)).toEqual([]);
  });

  it('kovansız ve referanssız bağlamda boş döner', () => {
    expect(evaluateAt(autumnFeedingRule, NOW, NO_PROFILE)).toEqual([]);
  });

  it('taslaklar şemaya uyar ve motorda hatasız çalışır', () => {
    for (const draft of evaluateAt(autumnFeedingRule, NOW, HIVES)) {
      expect(recommendationDraftSchema.safeParse(draft).success).toBe(true);
    }
    const result = createRuleEngine([autumnFeedingRule], createFixedClock(NOW)).run(
      ruleInput(HIVES),
    );
    expect(result.failures).toEqual([]);
    expect(result.recommendations).toEqual([
      expect.objectContaining({ ruleId: 'autumn-feeding', kind: 'feeding' }),
    ]);
  });
});
