import { createFixedClock } from '../../../lib/clock';
import {
  apiary,
  climateProfile,
  evaluateAt,
  hive,
  ruleInput,
  treatment,
} from '../../../test-utils/rule-fixtures';
import type { ClimateProfile } from '../../reference/climate-profile';
import { recommendationDraftSchema } from '../Recommendation';
import type { RuleContextInput } from '../RuleContext';
import { createRuleEngine } from '../RuleEngine';

import { autumnTreatmentRule } from './AutumnTreatmentRule';

// Test profili: ana akım Haziran–Temmuz, sonbahar bakımı Eylül → öneri 1 Ağustos, pencere
// 30 Eylül biter, 18 Temmuz'dan görünür.
const NOW = '2027-08-10T12:00:00Z';
const at = (day: string) => `${day}T12:00:00Z`;
const HIVES = { hives: [hive(1), hive(2)] };
const NO_PROFILE = { apiary: apiary({ climateProfileCode: null }), reference: {} };

function withProfile(data: Partial<ClimateProfile>): Partial<RuleContextInput> {
  return { ...HIVES, reference: { climateProfiles: [climateProfile(data)] } };
}

describe('autumnTreatmentRule', () => {
  it('ana akımın ertesi günü arılığa sonbahar varroa mücadelesini önerir', () => {
    expect(evaluateAt(autumnTreatmentRule, NOW, HIVES)).toEqual([
      {
        hiveId: null,
        period: '2027',
        dueOn: '2027-08-01',
        windowEndsOn: '2027-09-30',
        priority: 'normal',
        title: { key: 'calendar.rules.autumnTreatment.title' },
        reason: {
          key: 'calendar.rules.autumnTreatment.afterFlow',
          params: { flowEndsOn: '2027-07-31' },
        },
      },
    ]);
  });

  it('önerilen günün 14 gün öncesinden sonbahar bakımı ayının sonuna kadar görünür', () => {
    expect(evaluateAt(autumnTreatmentRule, at('2027-07-17'), HIVES)).toEqual([]);
    expect(evaluateAt(autumnTreatmentRule, at('2027-07-18'), HIVES)).toHaveLength(1);
    expect(evaluateAt(autumnTreatmentRule, at('2027-09-30'), HIVES)).toHaveLength(1);
    expect(evaluateAt(autumnTreatmentRule, at('2027-10-01'), HIVES)).toEqual([]);
    expect(evaluateAt(autumnTreatmentRule, at('2027-03-01'), HIVES)).toEqual([]);
  });

  it('profil yoksa ülke geneli Eylül ayını kullanır', () => {
    const input = { ...HIVES, ...NO_PROFILE };
    expect(evaluateAt(autumnTreatmentRule, at('2027-08-17'), input)).toEqual([]);
    expect(evaluateAt(autumnTreatmentRule, at('2027-08-18'), input)).toEqual([
      expect.objectContaining({
        dueOn: '2027-09-01',
        windowEndsOn: '2027-09-30',
        reason: { key: 'calendar.rules.autumnTreatment.autumnCare' },
      }),
    ]);
  });

  it('profilde ana akım yoksa sonbahar bakımı ayının tamamını kullanır', () => {
    const input = withProfile({ mainFlowMonths: [], autumnCareStartMonth: 10 });
    expect(evaluateAt(autumnTreatmentRule, at('2027-10-05'), input)).toEqual([
      expect.objectContaining({ dueOn: '2027-10-01', windowEndsOn: '2027-10-31' }),
    ]);
  });

  it('birden çok akımda son akımın bitişini kullanır', () => {
    const input = withProfile({
      mainFlowMonths: [
        { from: 4, to: 5 },
        { from: 7, to: 8 },
      ],
    });
    expect(evaluateAt(autumnTreatmentRule, at('2027-06-05'), input)).toEqual([]);
    expect(evaluateAt(autumnTreatmentRule, at('2027-09-05'), input)).toEqual([
      expect.objectContaining({
        dueOn: '2027-09-01',
        windowEndsOn: '2027-09-30',
        reason: expect.objectContaining({ params: { flowEndsOn: '2027-08-31' } }),
      }),
    ]);
  });

  it('Ege gibi geç biten akımda sonbahar bakımı Aralık olur', () => {
    const input = withProfile({
      mainFlowMonths: [{ from: 8, to: 11 }],
      autumnCareStartMonth: null,
    });
    expect(evaluateAt(autumnTreatmentRule, at('2027-11-16'), input)).toEqual([]);
    expect(evaluateAt(autumnTreatmentRule, at('2027-11-17'), input)).toEqual([
      expect.objectContaining({ period: '2027', dueOn: '2027-12-01', windowEndsOn: '2027-12-31' }),
    ]);
  });

  it('sonbahar bakımı ayı akımın bittiği aysa pencere akımdan sonraki aydır', () => {
    const input = withProfile({ mainFlowMonths: [{ from: 6, to: 9 }], autumnCareStartMonth: 9 });
    expect(evaluateAt(autumnTreatmentRule, at('2027-10-10'), input)).toEqual([
      expect.objectContaining({ dueOn: '2027-10-01', windowEndsOn: '2027-10-31' }),
    ]);
    expect(evaluateAt(autumnTreatmentRule, at('2027-11-01'), input)).toEqual([]);
  });

  it('Aralık sonunda biten akımın önerisi ertesi yılın dönemiyle Aralık ortasında görünür', () => {
    const input = withProfile({
      mainFlowMonths: [{ from: 10, to: 12 }],
      autumnCareStartMonth: null,
    });
    expect(evaluateAt(autumnTreatmentRule, at('2027-12-17'), input)).toEqual([]);
    expect(evaluateAt(autumnTreatmentRule, at('2027-12-18'), input)).toEqual([
      expect.objectContaining({ period: '2028', dueOn: '2028-01-01', windowEndsOn: '2028-01-31' }),
    ]);
    expect(evaluateAt(autumnTreatmentRule, at('2028-01-31'), input)).toEqual([
      expect.objectContaining({ period: '2028' }),
    ]);
  });

  it('her aktif kovan akımın sonunda ilaçlandıysa öneri yapmaz', () => {
    const treated = (first: string) => ({
      ...HIVES,
      treatments: [treatment(1, first), treatment(2, '2027-08-05')],
    });
    // Önerilen gün 1 Ağustos; 30 gün öncesi 2 Temmuz.
    expect(evaluateAt(autumnTreatmentRule, NOW, treated('2027-07-02'))).toEqual([]);
    expect(evaluateAt(autumnTreatmentRule, NOW, treated('2027-07-01'))).toHaveLength(1);
    expect(
      evaluateAt(autumnTreatmentRule, NOW, { ...HIVES, treatments: [treatment(1, '2027-08-05')] }),
    ).toHaveLength(1);
  });

  it('dönem pencerenin yılıdır; günden güne değişmez', () => {
    const engine = (day: string) =>
      createRuleEngine([autumnTreatmentRule], createFixedClock(at(day))).run(ruleInput(HIVES));
    const early = engine('2027-07-20');
    const late = engine('2027-09-20');
    expect(early.failures).toEqual([]);
    expect(late.failures).toEqual([]);
    expect(early.recommendations.map((r) => r.dedupKey)).toEqual([
      expect.stringMatching(/^autumn-varroa-treatment:apiary:.+:2027$/),
    ]);
    expect(late.recommendations.map((r) => r.dedupKey)).toEqual(
      early.recommendations.map((r) => r.dedupKey),
    );
    expect(early.recommendations[0]).toMatchObject({ kind: 'treatment' });
  });

  it('bütün taslaklar şemaya uyar', () => {
    const drafts = [
      ...evaluateAt(autumnTreatmentRule, NOW, HIVES),
      ...evaluateAt(autumnTreatmentRule, at('2027-09-10'), { ...HIVES, ...NO_PROFILE }),
    ];
    expect(drafts).toHaveLength(2);
    for (const draft of drafts)
      expect(recommendationDraftSchema.safeParse(draft).success).toBe(true);
  });

  it('kovansız ve referanssız bağlamda boş döner', () => {
    expect(evaluateAt(autumnTreatmentRule, NOW, { ...NO_PROFILE, hives: [] })).toEqual([]);
    expect(evaluateAt(autumnTreatmentRule, NOW, { hives: [] })).toEqual([]);
  });
});
