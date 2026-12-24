import { createFixedClock } from '../../../lib/clock';
import {
  apiary,
  climateProfile,
  evaluateAt,
  hive,
  inspection,
  ruleInput,
} from '../../../test-utils/rule-fixtures';
import type { RuleContextInput } from '../RuleContext';
import { recommendationDraftSchema } from '../Recommendation';
import { createRuleEngine } from '../RuleEngine';

import {
  INSPECTION_INTERVAL_DAYS,
  inspectionIntervalRule as rule,
  NEVER_INSPECTED_PERIOD,
} from './InspectionIntervalRule';

const at = (day: string) => `${day}T09:00:00Z`;
/** Denetim; kimlik `dönem` olarak geçerli olsun diye saatsiz. */
const inspected = (number: number, day: string) =>
  inspection(number, at(day), { id: `inspection-${number}-${day}` });

const withLastInspection = (day: string): Partial<RuleContextInput> => ({
  hives: [hive(1)],
  inspections: [inspected(1, day)],
});

describe('InspectionIntervalRule', () => {
  it('kimliği ve türü', () => {
    expect(rule).toMatchObject({ id: 'inspection-due', kind: 'inspection' });
    expect(INSPECTION_INTERVAL_DAYS).toBe(14);
  });

  it('son denetimden 14 gün sonra denetim önerir; günü gelmeden göstermez', () => {
    const input = withLastInspection('2027-05-01');
    expect(evaluateAt(rule, at('2027-05-14'), input)).toEqual([]);
    expect(evaluateAt(rule, at('2027-05-15'), input)).toEqual([
      {
        hiveId: 'hive-1',
        period: 'inspection-1-2027-05-01',
        dueOn: '2027-05-15',
        windowEndsOn: null,
        priority: 'normal',
        title: { key: 'calendar.rules.inspectionDue.title', params: { hiveNumber: 1 } },
        reason: {
          key: 'calendar.rules.inspectionDue.lastInspected',
          params: { days: 14, lastInspectedOn: '2027-05-01' },
        },
      },
    ]);
  });

  it('denetimsiz 21 gün geçince öncelik yüksek olur', () => {
    const input = withLastInspection('2027-05-01');
    expect(evaluateAt(rule, at('2027-05-21'), input)[0]?.priority).toBe('normal');
    expect(evaluateAt(rule, at('2027-05-22'), input)[0]).toMatchObject({
      dueOn: '2027-05-15',
      priority: 'high',
      reason: { params: { days: 21 } },
    });
  });

  it('aktif mevsim dışında (kışlatma, kritik ilkbahar) öneri yok', () => {
    const input = withLastInspection('2027-10-01');
    expect(evaluateAt(rule, at('2027-10-31'), input)).toHaveLength(1);
    expect(evaluateAt(rule, at('2027-11-01'), input)).toEqual([]);
    expect(evaluateAt(rule, at('2028-02-28'), input)).toEqual([]);
  });

  it('kıştan önceki denetimde gün mevsimin ilk gününe çekilir, süre oradan sayılır', () => {
    const input = withLastInspection('2026-10-20');
    expect(evaluateAt(rule, at('2027-03-01'), input)).toEqual([
      expect.objectContaining({
        period: 'inspection-1-2026-10-20',
        dueOn: '2027-03-01',
        priority: 'normal',
        reason: {
          key: 'calendar.rules.inspectionDue.lastInspected',
          params: { days: 132, lastInspectedOn: '2026-10-20' },
        },
      }),
    ]);
    expect(evaluateAt(rule, at('2027-03-22'), input)[0]?.priority).toBe('high');
  });

  it('hiç denetlenmemiş kovan: mevsim başında önerilir, dönem `none`', () => {
    const input = { hives: [hive(1)] };
    expect(evaluateAt(rule, at('2027-02-28'), input)).toEqual([]);
    const [draft] = evaluateAt(rule, at('2027-03-01'), input);
    expect(draft).toMatchObject({
      period: NEVER_INSPECTED_PERIOD,
      dueOn: '2027-03-01',
      priority: 'normal',
      reason: { key: 'calendar.rules.inspectionDue.neverInspected', params: {} },
    });
    expect(evaluateAt(rule, at('2027-03-22'), input)[0]?.priority).toBe('high');
  });

  it('mevsim içinde eklenen kovan eklendiği gün önerilir', () => {
    const input = { hives: [hive(1, { createdAt: '2027-04-10T08:00:00Z' })] };
    expect(evaluateAt(rule, at('2027-04-09'), input)).toEqual([]);
    expect(evaluateAt(rule, at('2027-04-10'), input)[0]).toMatchObject({
      dueOn: '2027-04-10',
      priority: 'normal',
    });
  });

  it('profil yoksa ülke geneli mevsim başı (Nisan) kullanılır', () => {
    const input = { apiary: apiary({ climateProfileCode: null }), hives: [hive(1)] };
    expect(evaluateAt(rule, at('2027-03-31'), input)).toEqual([]);
    expect(evaluateAt(rule, at('2027-04-01'), input)[0]?.dueOn).toBe('2027-04-01');
  });

  it('profilde ilk denetim ayı boşsa kritik ilkbaharın ertesi ayı kullanılır', () => {
    const input = {
      hives: [hive(1)],
      reference: {
        climateProfiles: [
          climateProfile({
            criticalSpringMonths: [{ from: 1, to: 3 }],
            firstInspectionMonth: null,
          }),
        ],
      },
    };
    expect(evaluateAt(rule, at('2027-03-31'), input)).toEqual([]);
    expect(evaluateAt(rule, at('2027-04-05'), input)[0]?.dueOn).toBe('2027-04-01');
  });

  it('yıl sonunu aşan mevsimde başlangıç geçen yıldandır', () => {
    const input = {
      hives: [hive(1)],
      reference: {
        climateProfiles: [climateProfile({ firstInspectionMonth: 4, winteringStartMonth: 2 })],
      },
    };
    expect(evaluateAt(rule, at('2028-01-10'), input)).toEqual([
      expect.objectContaining({ dueOn: '2027-04-01', priority: 'high' }),
    ]);
    expect(evaluateAt(rule, at('2028-02-01'), input)).toEqual([]);
  });

  it('kovan başına son denetime bakar; yakında denetlenen kovan atlanır', () => {
    const input = {
      hives: [hive(1), hive(2)],
      inspections: [
        inspected(1, '2027-05-20'),
        inspected(2, '2027-04-20'),
        inspected(2, '2027-05-02'),
      ],
    };
    expect(evaluateAt(rule, at('2027-05-25'), input)).toEqual([
      expect.objectContaining({ hiveId: 'hive-2', period: 'inspection-2-2027-05-02' }),
    ]);
  });

  it('dönem günden güne değişmez; yeni denetim yeni dönem açar', () => {
    const engine = (now: string, input: Partial<RuleContextInput>) =>
      createRuleEngine([rule], createFixedClock(now)).run(ruleInput(input)).recommendations;
    const before = engine(at('2027-05-16'), withLastInspection('2027-05-01'));
    const later = engine(at('2027-05-30'), withLastInspection('2027-05-01'));
    expect(later[0]?.dedupKey).toBe(before[0]?.dedupKey);
    expect(later[0]?.priority).toBe('high');

    const reinspected = engine(at('2027-06-20'), {
      hives: [hive(1)],
      inspections: [inspected(1, '2027-05-01'), inspected(1, '2027-06-05')],
    });
    expect(reinspected[0]?.period).toBe('inspection-1-2027-06-05');
    expect(reinspected[0]?.dedupKey).not.toBe(before[0]?.dedupKey);
  });

  it('taslaklar şemaya uyar ve motor hata yazmaz', () => {
    const input = ruleInput({
      hives: [hive(1), hive(2)],
      inspections: [inspected(1, '2027-04-01')],
    });
    const now = at('2027-05-10');
    const drafts = evaluateAt(rule, now, input);
    expect(drafts).toHaveLength(2);
    for (const draft of drafts)
      expect(recommendationDraftSchema.safeParse(draft).success).toBe(true);

    const result = createRuleEngine([rule], createFixedClock(now)).run(input);
    expect(result.failures).toEqual([]);
    expect(result.recommendations).toHaveLength(2);
  });

  it('kovan ve referans verisi yoksa boş döner', () => {
    expect(evaluateAt(rule, at('2027-05-10'), { reference: {} })).toEqual([]);
  });
});
