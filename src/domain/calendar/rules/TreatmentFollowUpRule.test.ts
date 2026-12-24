import { createFixedClock } from '../../../lib/clock';
import {
  apiary,
  evaluateAt,
  hive,
  ruleInput,
  treatment,
  treatmentProduct,
} from '../../../test-utils/rule-fixtures';
import type { TreatmentProduct } from '../../reference/treatment-product';
import { recommendationDraftSchema } from '../Recommendation';
import type { RuleContextInput } from '../RuleContext';
import { createRuleEngine } from '../RuleEngine';

import { DEFAULT_TREATMENT_DAYS, treatmentFollowUpRule } from './TreatmentFollowUpRule';

// Bayvarol şeritleri 1 Mart'ta takıldı; etikete göre 28–42 gün: öneri 29 Mart, pencere 12 Nisan
// biter, 15 Mart'tan görünür.
const STARTED_ON = '2027-03-01';
const NOW = '2027-03-20T12:00:00Z';
const at = (day: string) => `${day}T12:00:00Z`;

const products = (data: Partial<TreatmentProduct> = {}) => ({
  treatmentProducts: [treatmentProduct('bayvarol', { name: 'Bayvarol 3,6 mg', ...data })],
});

function input(overrides: Partial<RuleContextInput> = {}): Partial<RuleContextInput> {
  return {
    hives: [hive(1), hive(2)],
    treatments: [treatment(1, STARTED_ON, { productCode: 'bayvarol' })],
    reference: products(),
    ...overrides,
  };
}

describe('treatmentFollowUpRule', () => {
  it('etikete göre şeridin çıkarılacağı günü önerir', () => {
    expect(evaluateAt(treatmentFollowUpRule, NOW, input())).toEqual([
      {
        hiveId: 'hive-1',
        period: 'treatment-1-2027-03-01',
        dueOn: '2027-03-29',
        windowEndsOn: '2027-04-12',
        priority: 'normal',
        title: {
          key: 'calendar.rules.treatmentFollowUp.title',
          params: { product: 'Bayvarol 3,6 mg', startedOn: STARTED_ON },
        },
        reason: {
          key: 'calendar.rules.treatmentFollowUp.labelDays',
          params: { startedOn: STARTED_ON, min: 28, max: 42 },
        },
      },
    ]);
  });

  it('önerilen günün 14 gün öncesinden görünür; pencere bitince kalır ve önceliği yükselir', () => {
    expect(evaluateAt(treatmentFollowUpRule, at('2027-03-14'), input())).toEqual([]);
    expect(evaluateAt(treatmentFollowUpRule, at('2027-03-15'), input())).toEqual([
      expect.objectContaining({ priority: 'normal' }),
    ]);
    expect(evaluateAt(treatmentFollowUpRule, at('2027-04-12'), input())).toEqual([
      expect.objectContaining({ priority: 'normal' }),
    ]);
    expect(evaluateAt(treatmentFollowUpRule, at('2027-04-13'), input())).toEqual([
      expect.objectContaining({ priority: 'high' }),
    ]);
    expect(evaluateAt(treatmentFollowUpRule, at('2027-09-01'), input())).toEqual([
      expect.objectContaining({ dueOn: '2027-03-29', priority: 'high' }),
    ]);
  });

  it('bitiş günü yazılmış ilaçlama için öneri yapmaz', () => {
    const treatments = [
      treatment(1, STARTED_ON, { productCode: 'bayvarol', endedOn: '2027-04-01' }),
    ];
    expect(evaluateAt(treatmentFollowUpRule, at('2027-04-20'), input({ treatments }))).toEqual([]);
  });

  it('etikette tek süre varsa gerekçede tek gün sayısı verir', () => {
    const reference = products({ treatmentDays: { min: 42, max: 42 } });
    expect(evaluateAt(treatmentFollowUpRule, at('2027-04-01'), input({ reference }))).toEqual([
      expect.objectContaining({
        dueOn: '2027-04-12',
        windowEndsOn: '2027-04-12',
        reason: {
          key: 'calendar.rules.treatmentFollowUp.labelDay',
          params: { startedOn: STARTED_ON, days: 42 },
        },
      }),
    ]);
  });

  it.each([
    ['doğrulanmamış', products({ reviewStatus: 'secondary' }), 'Bayvarol 3,6 mg'],
    ['etikette süresi olmayan', products({ treatmentDays: null }), 'Bayvarol 3,6 mg'],
    ['referansta bulunmayan', { treatmentProducts: [] }, 'bayvarol'],
  ])('%s üründe 42 gün varsayar ve etiketi kontrol etmeyi söyler', (_, reference, product) => {
    const [draft] = evaluateAt(treatmentFollowUpRule, at('2027-04-01'), input({ reference }));
    expect(draft).toEqual(
      expect.objectContaining({
        dueOn: '2027-04-12',
        windowEndsOn: null,
        priority: 'normal',
        title: expect.objectContaining({ params: { product, startedOn: STARTED_ON } }),
        reason: {
          key: 'calendar.rules.treatmentFollowUp.checkLabel',
          params: { startedOn: STARTED_ON, days: DEFAULT_TREATMENT_DAYS },
        },
      }),
    );
  });

  it('elle yazılmış ürün adını olduğu gibi kullanır; pencere yoksa önerilen gün geçince öncelik yükselir', () => {
    const treatments = [treatment(2, STARTED_ON, { productCode: 'Oksalik asit' })];
    const evaluate = (day: string) =>
      evaluateAt(treatmentFollowUpRule, at(day), input({ treatments, reference: {} }));
    expect(evaluate('2027-03-28')).toEqual([]);
    expect(evaluate('2027-03-29')).toEqual([
      expect.objectContaining({
        hiveId: 'hive-2',
        title: expect.objectContaining({
          params: { product: 'Oksalik asit', startedOn: STARTED_ON },
        }),
      }),
    ]);
    expect(evaluate('2027-04-12')).toEqual([expect.objectContaining({ priority: 'normal' })]);
    expect(evaluate('2027-04-13')).toEqual([expect.objectContaining({ priority: 'high' })]);
  });

  it('her süren ilaçlama için ayrı öneri yapar', () => {
    const treatments = [
      treatment(1, STARTED_ON, { productCode: 'bayvarol' }),
      treatment(2, '2027-03-05', { productCode: 'bayvarol' }),
      treatment(2, '2027-02-20', { productCode: 'bayvarol', endedOn: '2027-03-04' }),
    ];
    const drafts = evaluateAt(treatmentFollowUpRule, NOW, input({ treatments }));
    expect(drafts.map((d) => [d.hiveId, d.period, d.dueOn])).toEqual([
      ['hive-1', 'treatment-1-2027-03-01', '2027-03-29'],
      ['hive-2', 'treatment-2-2027-03-05', '2027-04-02'],
    ]);
  });

  it('dönem ilaçlamanın kimliğidir; günden güne değişmez', () => {
    const engine = (day: string) =>
      createRuleEngine([treatmentFollowUpRule], createFixedClock(at(day))).run(ruleInput(input()));
    const early = engine('2027-03-16');
    const late = engine('2027-05-01');
    expect(early.failures).toEqual([]);
    expect(late.failures).toEqual([]);
    expect(early.recommendations.map((r) => r.dedupKey)).toEqual([
      'treatment-removal:hive:hive-1:treatment-1-2027-03-01',
    ]);
    expect(late.recommendations.map((r) => r.dedupKey)).toEqual(
      early.recommendations.map((r) => r.dedupKey),
    );
    expect(late.recommendations[0]).toMatchObject({ kind: 'treatment', priority: 'high' });
  });

  it('bütün taslaklar şemaya uyar', () => {
    const treatments = [
      treatment(1, STARTED_ON, { productCode: 'bayvarol' }),
      treatment(2, STARTED_ON, { productCode: 'Oksalik asit' }),
    ];
    const drafts = evaluateAt(treatmentFollowUpRule, at('2027-04-20'), input({ treatments }));
    expect(drafts).toHaveLength(2);
    for (const draft of drafts)
      expect(recommendationDraftSchema.safeParse(draft).success).toBe(true);
  });

  it('kovansız ve referanssız bağlamda boş döner', () => {
    const empty = { apiary: apiary({ climateProfileCode: null }), hives: [], reference: {} };
    expect(evaluateAt(treatmentFollowUpRule, NOW, empty)).toEqual([]);
  });
});
