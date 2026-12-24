import { createFixedClock } from '../../../lib/clock';
import {
  apiary,
  climateProfile,
  evaluateAt,
  harvest,
  hive,
  ruleInput,
  treatment,
} from '../../../test-utils/rule-fixtures';
import type { ClimateProfile } from '../../reference/climate-profile';
import { recommendationDraftSchema } from '../Recommendation';
import type { RuleContextInput } from '../RuleContext';
import { createRuleEngine } from '../RuleEngine';

import { harvestRule } from './HarvestRule';

// Test profili: ana akım Haziran–Temmuz, 31 Temmuz biter → sağım 24 Temmuz–30 Ağustos,
// 10 Temmuz'dan görünür.
const NOW = '2027-07-25T12:00:00Z';
const at = (day: string) => `${day}T12:00:00Z`;
const HIVES = { hives: [hive(1), hive(2)] };
const ONE_HIVE = { hives: [hive(1)] };
const NO_PROFILE = { apiary: apiary({ climateProfileCode: null }), reference: {} };

function withProfile(
  data: Partial<ClimateProfile>,
  input: Partial<RuleContextInput> = HIVES,
): Partial<RuleContextInput> {
  return { ...input, reference: { climateProfiles: [climateProfile(data)] } };
}

describe('harvestRule', () => {
  it('ana akımın sonunda her kovana bal sağımını önerir', () => {
    const afterFlow = {
      key: 'calendar.rules.harvest.afterFlow',
      params: { flowEndsOn: '2027-07-31' },
    };
    expect(evaluateAt(harvestRule, NOW, HIVES)).toEqual([
      {
        hiveId: 'hive-1',
        period: '2027-6',
        dueOn: '2027-07-24',
        windowEndsOn: '2027-08-30',
        priority: 'normal',
        title: { key: 'calendar.rules.harvest.title', params: { hive: 1 } },
        reason: afterFlow,
      },
      expect.objectContaining({
        hiveId: 'hive-2',
        period: '2027-6',
        title: { key: 'calendar.rules.harvest.title', params: { hive: 2 } },
        reason: afterFlow,
      }),
    ]);
  });

  it('akım bitişinin 21 gün öncesinden 30 gün sonrasına kadar görünür; sonra ertesi yıla atlamaz', () => {
    expect(evaluateAt(harvestRule, at('2027-07-09'), ONE_HIVE)).toEqual([]);
    expect(evaluateAt(harvestRule, at('2027-07-10'), ONE_HIVE)).toHaveLength(1);
    expect(evaluateAt(harvestRule, at('2027-08-30'), ONE_HIVE)).toEqual([
      expect.objectContaining({ period: '2027-6', dueOn: '2027-07-24' }),
    ]);
    expect(evaluateAt(harvestRule, at('2027-08-31'), ONE_HIVE)).toEqual([]);
    expect(evaluateAt(harvestRule, at('2028-01-15'), ONE_HIVE)).toEqual([]);
  });

  it('ana akım bilinmiyorsa öneri yapmaz', () => {
    expect(evaluateAt(harvestRule, NOW, { ...HIVES, ...NO_PROFILE })).toEqual([]);
    expect(evaluateAt(harvestRule, NOW, withProfile({ mainFlowMonths: [] }))).toEqual([]);
  });

  it('her ana akım için ayrı öneri yapar', () => {
    const input = withProfile(
      {
        mainFlowMonths: [
          { from: 4, to: 5 },
          { from: 7, to: 8 },
        ],
      },
      ONE_HIVE,
    );
    expect(evaluateAt(harvestRule, at('2027-05-28'), input)).toEqual([
      expect.objectContaining({
        period: '2027-4',
        dueOn: '2027-05-24',
        windowEndsOn: '2027-06-30',
      }),
    ]);
    expect(evaluateAt(harvestRule, at('2027-08-28'), input)).toEqual([
      expect.objectContaining({
        period: '2027-7',
        dueOn: '2027-08-24',
        windowEndsOn: '2027-09-30',
      }),
    ]);
  });

  it('yıl sonunu aşan akımın sağımı akımın başladığı yılın dönemiyle önerilir', () => {
    const input = withProfile({ mainFlowMonths: [{ from: 11, to: 1 }] }, ONE_HIVE);
    expect(evaluateAt(harvestRule, at('2028-02-10'), input)).toEqual([
      expect.objectContaining({
        period: '2027-11',
        dueOn: '2028-01-24',
        windowEndsOn: '2028-03-01',
      }),
    ]);
  });

  it('akımın başından bu yana sağılan kovana öneri yapmaz', () => {
    const input = { ...HIVES, harvests: [harvest(1, '2027-07-28', 12)] };
    expect(evaluateAt(harvestRule, at('2027-08-02'), input).map((d) => d.hiveId)).toEqual([
      'hive-2',
    ]);
    const springHarvest = { ...ONE_HIVE, harvests: [harvest(1, '2027-05-20', 8)] };
    expect(evaluateAt(harvestRule, at('2027-08-02'), springHarvest)).toHaveLength(1);
  });

  it('arınma süresi sağım penceresine taşarsa öneri arınmanın ertesi gününe kayar', () => {
    const input = {
      ...ONE_HIVE,
      treatments: [treatment(1, '2027-07-01', { endedOn: '2027-07-20', withdrawalDays: 14 })],
    };
    expect(evaluateAt(harvestRule, NOW, input)).toEqual([
      expect.objectContaining({
        period: '2027-6',
        dueOn: '2027-08-04',
        windowEndsOn: '2027-08-30',
        reason: {
          key: 'calendar.rules.harvest.withdrawal',
          params: { withdrawalEndsOn: '2027-08-03' },
        },
      }),
    ]);
  });

  it('arınma pencerenin sonunu geçerse pencere yeni günden 14 gün sonra biter', () => {
    const input = {
      ...ONE_HIVE,
      treatments: [treatment(1, '2027-08-01', { endedOn: '2027-08-20', withdrawalDays: 30 })],
    };
    const postponed = expect.objectContaining({
      period: '2027-6',
      dueOn: '2027-09-20',
      windowEndsOn: '2027-10-04',
    });
    expect(evaluateAt(harvestRule, at('2027-08-25'), input)).toEqual([postponed]);
    expect(evaluateAt(harvestRule, at('2027-10-04'), input)).toEqual([postponed]);
    expect(evaluateAt(harvestRule, at('2027-10-05'), input)).toEqual([]);
  });

  it('birden çok ilaçlamada en geç biten arınmayı kullanır', () => {
    const input = {
      ...ONE_HIVE,
      treatments: [
        treatment(1, '2027-07-01', { endedOn: '2027-07-27', withdrawalDays: 14 }),
        treatment(1, '2027-07-02', { endedOn: '2027-07-20', withdrawalDays: 14 }),
      ],
    };
    expect(evaluateAt(harvestRule, NOW, input)).toEqual([
      expect.objectContaining({
        dueOn: '2027-08-11',
        reason: expect.objectContaining({ params: { withdrawalEndsOn: '2027-08-10' } }),
      }),
    ]);
  });

  it('bitiş günü girilmemiş ilaçlamada arınmayı başlangıçtan sayar', () => {
    const input = {
      ...ONE_HIVE,
      treatments: [treatment(1, '2027-07-15', { withdrawalDays: 14 })],
    };
    expect(evaluateAt(harvestRule, NOW, input)).toEqual([
      expect.objectContaining({ dueOn: '2027-07-30', windowEndsOn: '2027-08-30' }),
    ]);
  });

  it('sağımdan önce biten ya da arınması olmayan ilaçlama öneriyi kaydırmaz', () => {
    const input = {
      ...ONE_HIVE,
      treatments: [
        treatment(1, '2027-05-01', { endedOn: '2027-06-01', withdrawalDays: 14 }),
        treatment(1, '2027-07-20', { endedOn: '2027-07-27', withdrawalDays: 0 }),
      ],
    };
    expect(evaluateAt(harvestRule, NOW, input)).toEqual([
      expect.objectContaining({
        dueOn: '2027-07-24',
        reason: expect.objectContaining({ key: 'calendar.rules.harvest.afterFlow' }),
      }),
    ]);
  });

  it('bu yılın ilaçlaması geçen yılın sağımını yeniden açmaz', () => {
    const input = {
      ...ONE_HIVE,
      treatments: [treatment(1, '2028-07-01', { endedOn: '2028-07-10', withdrawalDays: 14 })],
    };
    expect(evaluateAt(harvestRule, at('2028-07-15'), input)).toEqual([
      expect.objectContaining({ period: '2028-6', dueOn: '2028-07-25' }),
    ]);
  });

  it('dönem akımın yılı ve ayıdır; arınma kaydırsa da değişmez', () => {
    const input = ruleInput({
      ...ONE_HIVE,
      treatments: [treatment(1, '2027-07-15', { endedOn: '2027-07-20', withdrawalDays: 14 })],
    });
    const engine = (day: string) =>
      createRuleEngine([harvestRule], createFixedClock(at(day))).run(input);
    const early = engine('2027-07-12');
    const late = engine('2027-08-29');
    expect(early.failures).toEqual([]);
    expect(late.failures).toEqual([]);
    expect(early.recommendations.map((r) => r.dedupKey)).toEqual([
      'honey-harvest:hive:hive-1:2027-6',
    ]);
    expect(late.recommendations.map((r) => r.dedupKey)).toEqual(
      early.recommendations.map((r) => r.dedupKey),
    );
    expect(early.recommendations[0]).toMatchObject({ kind: 'harvest', dueOn: '2027-08-04' });
  });

  it('bütün taslaklar şemaya uyar', () => {
    const drafts = [
      ...evaluateAt(harvestRule, NOW, HIVES),
      ...evaluateAt(harvestRule, at('2027-08-25'), {
        ...ONE_HIVE,
        treatments: [treatment(1, '2027-08-01', { endedOn: '2027-08-20', withdrawalDays: 30 })],
      }),
    ];
    expect(drafts).toHaveLength(3);
    for (const draft of drafts)
      expect(recommendationDraftSchema.safeParse(draft).success).toBe(true);
  });

  it('kovansız ve referanssız bağlamda boş döner', () => {
    expect(evaluateAt(harvestRule, NOW, { ...NO_PROFILE, hives: [] })).toEqual([]);
    expect(evaluateAt(harvestRule, NOW, { hives: [] })).toEqual([]);
  });
});
