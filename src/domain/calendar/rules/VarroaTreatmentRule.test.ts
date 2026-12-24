import { createFixedClock } from '../../../lib/clock';
import type { MonthRange } from '../../reference/reference-fields';
import {
  apiary,
  climateProfile,
  evaluateAt,
  hive,
  inspection,
  ruleInput,
  treatment,
  varroaSample,
} from '../../../test-utils/rule-fixtures';
import type { Inspection } from '../../entities/inspection';
import type { RuleContextInput } from '../RuleContext';
import { recommendationDraftSchema } from '../Recommendation';
import { createRuleEngine } from '../RuleEngine';

import { MAX_MEASUREMENT_AGE_DAYS, varroaTreatmentRule as rule } from './VarroaTreatmentRule';

const at = (day: string) => `${day}T09:00:00Z`;
/** Denetim; kimlik `dönem` olarak geçerli olsun diye saatsiz. */
const inspected = (day: string, overrides: Partial<Inspection> = {}) =>
  inspection(1, at(day), { id: `inspection-1-${day}`, ...overrides });

/** 1 numaralı kovan ve verilen kayıtlar; varsayılan profilde ana akım Haziran–Temmuz. */
const records = (input: Partial<RuleContextInput>): Partial<RuleContextInput> => ({
  hives: [hive(1)],
  ...input,
});
/** 300 arıda 12 akar: %4, yüksek. */
const highOn = (day: string) => inspected(day, varroaSample(12));
const withFlows = (mainFlowMonths: MonthRange[]) => ({
  climateProfiles: [climateProfile({ mainFlowMonths })],
});

describe('VarroaTreatmentRule', () => {
  it('kimliği ve türü', () => {
    expect(rule).toMatchObject({ id: 'varroa-high', kind: 'treatment' });
  });

  it('yüksek varroa ölçümünde ölçüm günü için mücadele planı önerir', () => {
    expect(
      evaluateAt(rule, at('2027-05-12'), records({ inspections: [highOn('2027-05-10')] })),
    ).toEqual([
      {
        hiveId: 'hive-1',
        period: 'inspection-1-2027-05-10',
        dueOn: '2027-05-10',
        windowEndsOn: null,
        priority: 'high',
        title: { key: 'calendar.rules.varroaHigh.title', params: { hiveNumber: 1 } },
        reason: {
          key: 'calendar.rules.varroaHigh.measured',
          params: { rate: 4, measuredOn: '2027-05-10' },
        },
      },
    ]);
  });

  it('yalnızca yüksek düzeyde önerir: %3 yüksek, %2,3 orta', () => {
    const rateOf = (mites: number) =>
      evaluateAt(
        rule,
        at('2027-05-12'),
        records({ inspections: [inspected('2027-05-10', varroaSample(mites))] }),
      );
    expect(rateOf(9)[0]?.reason).toMatchObject({ params: { rate: 3 } });
    expect(rateOf(7)).toEqual([]);
    expect(rateOf(1)).toEqual([]);
  });

  it('yapışkan tabla ölçümü atlanır, önceki oranlı ölçüm geçerli kalır', () => {
    const stickyBoard = inspected('2027-05-20', {
      varroaMethod: 'sticky_board',
      varroaMiteCount: 50,
      varroaSampleSize: null,
    });
    const drafts = evaluateAt(
      rule,
      at('2027-05-22'),
      records({ inspections: [highOn('2027-05-10'), stickyBoard, inspected('2027-05-21')] }),
    );
    expect(drafts).toEqual([expect.objectContaining({ period: 'inspection-1-2027-05-10' })]);
    // Yalnızca yapışkan tabla sayımı ya da ölçümsüz denetim varsa oran yoktur.
    expect(
      evaluateAt(
        rule,
        at('2027-05-22'),
        records({ inspections: [stickyBoard, inspected('2027-05-21')] }),
      ),
    ).toEqual([]);
  });

  it('daha yeni ölçüm yüksek değilse öneri düşer', () => {
    const lower = inspected('2027-05-20', varroaSample(3));
    expect(
      evaluateAt(rule, at('2027-05-22'), records({ inspections: [highOn('2027-05-10'), lower] })),
    ).toEqual([]);
  });

  it('ölçüm günü ya da sonrasında başlayan ilaçlama varsa öneri yok', () => {
    const inspections = [highOn('2027-05-10')];
    const withTreatment = (startedOn: string) =>
      evaluateAt(
        rule,
        at('2027-05-12'),
        records({ inspections, treatments: [treatment(1, startedOn)] }),
      );
    expect(withTreatment('2027-05-10')).toEqual([]);
    expect(withTreatment('2027-05-11')).toEqual([]);
    expect(withTreatment('2027-05-09')).toHaveLength(1);
  });

  it(`${MAX_MEASUREMENT_AGE_DAYS} günden eski ölçüm için öneri yok`, () => {
    const input = records({ inspections: [highOn('2027-03-01')] });
    expect(evaluateAt(rule, at('2027-04-30'), input)).toHaveLength(1);
    expect(evaluateAt(rule, at('2027-05-01'), input)).toEqual([]);
  });

  it('bal akımında ilaç kullanılmaz: gün akım bitiminin ertesine kayar', () => {
    const during = evaluateAt(
      rule,
      at('2027-06-10'),
      records({ inspections: [highOn('2027-06-05')] }),
    );
    expect(during).toEqual([
      expect.objectContaining({
        dueOn: '2027-08-01',
        reason: {
          key: 'calendar.rules.varroaHigh.afterFlow',
          params: { rate: 4, measuredOn: '2027-06-05' },
        },
      }),
    ]);
    const before = evaluateAt(
      rule,
      at('2027-05-31'),
      records({ inspections: [highOn('2027-05-20')] }),
    );
    expect(before[0]).toMatchObject({
      dueOn: '2027-05-20',
      reason: { key: 'calendar.rules.varroaHigh.measured' },
    });
    const after = evaluateAt(
      rule,
      at('2027-08-01'),
      records({ inspections: [highOn('2027-07-20')] }),
    );
    expect(after[0]).toMatchObject({
      dueOn: '2027-07-20',
      reason: { key: 'calendar.rules.varroaHigh.measured' },
    });
  });

  it('art arda akımlar birlikte atlanır; yıl sonunu aşan akım ertesi yıl biter', () => {
    const chained = records({
      inspections: [highOn('2027-06-05')],
      reference: withFlows([
        { from: 6, to: 7 },
        { from: 8, to: 8 },
      ]),
    });
    expect(evaluateAt(rule, at('2027-06-10'), chained)[0]?.dueOn).toBe('2027-09-01');

    const wrapping = records({
      inspections: [highOn('2027-12-05')],
      reference: withFlows([{ from: 11, to: 1 }]),
    });
    expect(evaluateAt(rule, at('2027-12-10'), wrapping)[0]?.dueOn).toBe('2028-02-01');
    expect(evaluateAt(rule, at('2028-01-05'), wrapping)[0]?.dueOn).toBe('2028-02-01');
  });

  it('ana akım bilinmiyorsa (profil yok ya da boş) gün kaydırılmaz', () => {
    const inspections = [highOn('2027-06-05')];
    const noProfile = records({ apiary: apiary({ climateProfileCode: null }), inspections });
    expect(evaluateAt(rule, at('2027-06-10'), noProfile)[0]).toMatchObject({
      dueOn: '2027-06-05',
      reason: { key: 'calendar.rules.varroaHigh.measured' },
    });
    const emptyFlow = records({ inspections, reference: withFlows([]) });
    expect(evaluateAt(rule, at('2027-06-10'), emptyFlow)[0]?.dueOn).toBe('2027-06-05');
  });

  it('dönem ölçümün kimliğidir; gün akım yüzünden kaysa da değişmez', () => {
    const input = ruleInput(records({ inspections: [highOn('2027-05-25')] }));
    const run = (now: string) =>
      createRuleEngine([rule], createFixedClock(now)).run(input).recommendations;
    const [beforeFlow] = run(at('2027-05-26'));
    const [duringFlow] = run(at('2027-06-02'));
    expect(beforeFlow?.dueOn).toBe('2027-05-25');
    expect(duringFlow?.dueOn).toBe('2027-08-01');
    expect(duringFlow?.dedupKey).toBe(beforeFlow?.dedupKey);
  });

  it('taslaklar şemaya uyar ve motor hata yazmaz', () => {
    const input = ruleInput({
      hives: [hive(1), hive(2)],
      inspections: [
        highOn('2027-06-05'),
        inspection(2, at('2027-06-01'), { id: 'inspection-2', ...varroaSample(20) }),
      ],
    });
    const now = at('2027-06-10');
    const drafts = evaluateAt(rule, now, input);
    expect(drafts).toHaveLength(2);
    for (const draft of drafts)
      expect(recommendationDraftSchema.safeParse(draft).success).toBe(true);

    const result = createRuleEngine([rule], createFixedClock(now)).run(input);
    expect(result.failures).toEqual([]);
    expect(result.recommendations).toHaveLength(2);
  });

  it('kovan ve referans verisi yoksa boş döner', () => {
    expect(evaluateAt(rule, at('2027-06-10'), { reference: {} })).toEqual([]);
  });
});
