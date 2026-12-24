import { createFixedClock } from '../../../lib/clock';
import {
  apiary,
  climateProfile,
  evaluateAt,
  hive,
  inspection,
  ruleInput,
} from '../../../test-utils/rule-fixtures';
import type { Inspection } from '../../entities/inspection';
import type { ClimateProfile } from '../../reference/climate-profile';
import { recommendationDraftSchema } from '../Recommendation';
import type { RuleContextInput } from '../RuleContext';
import { createRuleEngine } from '../RuleEngine';

import { swarmPreventionRule } from './SwarmPreventionRule';

// Test profili: ana akım 1 Haziran'da başlar → oğul mevsimi 20 Nisan–31 Mayıs (önceden görünmez).
const NOW = '2027-05-10T12:00:00Z';
const at = (day: string) => `${day}T12:00:00Z`;
const NO_PROFILE = { apiary: apiary({ climateProfileCode: null }), reference: {} };

const frames = (beeFrames: number | null, broodFrames: number | null): Partial<Inspection> => ({
  beeFrames,
  broodFrames,
});

/** Kovan 1 güçlü (9 arı, 7 yavru), kovan 2 zayıf (5 arı, 3 yavru); ikisi de 5 Mayıs'ta denetlendi. */
function input(overrides: Partial<RuleContextInput> = {}): Partial<RuleContextInput> {
  return {
    hives: [hive(1), hive(2)],
    inspections: [
      inspection(1, '2027-05-05T09:00:00Z', frames(9, 7)),
      inspection(2, '2027-05-05T09:30:00Z', frames(5, 3)),
    ],
    ...overrides,
  };
}

const withProfile = (data: Partial<ClimateProfile>) =>
  input({ reference: { climateProfiles: [climateProfile(data)] } });

const oneHive = (inspected: Partial<Inspection>, inspectedAt = '2027-05-05T09:00:00Z') =>
  input({ hives: [hive(1)], inspections: [inspection(1, inspectedAt, inspected)] });

describe('swarmPreventionRule', () => {
  it('ana akımdan önceki 6 haftada güçlü kovana oğul önlemi önerir', () => {
    expect(evaluateAt(swarmPreventionRule, NOW, input())).toEqual([
      {
        hiveId: 'hive-1',
        period: '2027',
        dueOn: '2027-04-20',
        windowEndsOn: '2027-05-31',
        priority: 'normal',
        title: { key: 'calendar.rules.swarmPrevention.title', params: { hive: 1 } },
        reason: {
          key: 'calendar.rules.swarmPrevention.strongColony',
          params: { beeFrames: 9, broodFrames: 7 },
        },
      },
    ]);
  });

  it('yalnızca pencerenin içinde görünür', () => {
    const hives = oneHive(frames(9, 7), '2027-04-15T09:00:00Z');
    expect(evaluateAt(swarmPreventionRule, at('2027-04-19'), hives)).toEqual([]);
    expect(evaluateAt(swarmPreventionRule, at('2027-04-20'), hives)).toHaveLength(1);
    const late = oneHive(frames(9, 7), '2027-05-20T09:00:00Z');
    expect(evaluateAt(swarmPreventionRule, at('2027-05-31'), late)).toHaveLength(1);
    expect(evaluateAt(swarmPreventionRule, at('2027-06-01'), late)).toEqual([]);
    expect(evaluateAt(swarmPreventionRule, at('2027-07-15'), late)).toEqual([]);
  });

  it('10 çerçeve ve üzeri arıda öncelik yüksektir', () => {
    expect(evaluateAt(swarmPreventionRule, NOW, oneHive(frames(10, 7)))).toEqual([
      expect.objectContaining({ priority: 'high' }),
    ]);
  });

  it('8 çerçeve arı ya da 6 çerçeve yavru güçlü sayılır; girilmemiş sayı gerekçeye yazılmaz', () => {
    expect(evaluateAt(swarmPreventionRule, NOW, oneHive(frames(8, null)))).toEqual([
      expect.objectContaining({
        priority: 'normal',
        reason: { key: 'calendar.rules.swarmPrevention.strongBees', params: { beeFrames: 8 } },
      }),
    ]);
    expect(evaluateAt(swarmPreventionRule, NOW, oneHive(frames(null, 6)))).toEqual([
      expect.objectContaining({
        reason: { key: 'calendar.rules.swarmPrevention.strongBrood', params: { broodFrames: 6 } },
      }),
    ]);
    expect(evaluateAt(swarmPreventionRule, NOW, oneHive(frames(7, 5)))).toEqual([]);
    expect(evaluateAt(swarmPreventionRule, NOW, oneHive(frames(null, null)))).toEqual([]);
  });

  it('en yeni denetim son 21 günde yapılmış olmalı ve yalnızca o okunur', () => {
    expect(
      evaluateAt(swarmPreventionRule, NOW, oneHive(frames(9, 7), '2027-04-20T09:00:00Z')),
    ).toHaveLength(1);
    expect(
      evaluateAt(swarmPreventionRule, NOW, oneHive(frames(9, 7), '2027-04-19T09:00:00Z')),
    ).toEqual([]);
    const weakerNow = input({
      hives: [hive(1)],
      inspections: [
        inspection(1, '2027-05-01T09:00:00Z', frames(10, 8)),
        inspection(1, '2027-05-08T09:00:00Z', frames(5, 3)),
      ],
    });
    expect(evaluateAt(swarmPreventionRule, NOW, weakerNow)).toEqual([]);
    expect(evaluateAt(swarmPreventionRule, NOW, input({ inspections: [] }))).toEqual([]);
  });

  it('ana akım bilinmiyorsa sezon başının ertesi ayını yaklaşık dönem olarak kullanır', () => {
    // Profil yok: sezon başı Nisan → Mayıs.
    const noProfile = { ...input(), ...NO_PROFILE };
    expect(evaluateAt(swarmPreventionRule, NOW, noProfile)).toEqual([
      expect.objectContaining({
        dueOn: '2027-05-01',
        windowEndsOn: '2027-05-31',
        reason: {
          key: 'calendar.rules.swarmPrevention.approximate',
          params: { beeFrames: 9, broodFrames: 7 },
        },
      }),
    ]);
    const early = { ...oneHive(frames(9, 7), '2027-04-25T09:00:00Z'), ...NO_PROFILE };
    expect(evaluateAt(swarmPreventionRule, at('2027-04-30'), early)).toEqual([]);
    // Profilde ana akım boş, ilk denetim Mart → Nisan.
    const noFlow = {
      ...withProfile({ mainFlowMonths: [] }),
      inspections: [inspection(1, '2027-04-25T09:00:00Z', frames(9, 7))],
    };
    expect(evaluateAt(swarmPreventionRule, at('2027-04-28'), noFlow)).toEqual([
      expect.objectContaining({
        dueOn: '2027-04-01',
        windowEndsOn: '2027-04-30',
        reason: expect.objectContaining({ key: 'calendar.rules.swarmPrevention.approximate' }),
      }),
    ]);
    expect(evaluateAt(swarmPreventionRule, at('2027-05-01'), noFlow)).toEqual([]);
  });

  it('birden çok akımda ilk akımdan önceki haftaları kullanır', () => {
    const input = withProfile({
      mainFlowMonths: [
        { from: 4, to: 5 },
        { from: 7, to: 8 },
      ],
    });
    expect(evaluateAt(swarmPreventionRule, NOW, input)).toEqual([]);
    const march = {
      ...input,
      inspections: [inspection(1, '2027-03-10T09:00:00Z', frames(9, 7))],
    };
    expect(evaluateAt(swarmPreventionRule, at('2027-03-15'), march)).toEqual([
      expect.objectContaining({ dueOn: '2027-02-18', windowEndsOn: '2027-03-31' }),
    ]);
  });

  it('Ocak ayında başlayan akımın oğul mevsimi akımın yılının dönemidir', () => {
    const input = {
      ...withProfile({ mainFlowMonths: [{ from: 1, to: 2 }] }),
      inspections: [inspection(1, '2027-12-05T09:00:00Z', frames(9, 7))],
    };
    expect(evaluateAt(swarmPreventionRule, at('2027-12-10'), input)).toEqual([
      expect.objectContaining({ period: '2028', dueOn: '2027-11-20', windowEndsOn: '2027-12-31' }),
    ]);
  });

  it('dönem pencerenin yılıdır; günden güne değişmez', () => {
    const engine = (now: string, inspectedAt: string) =>
      createRuleEngine([swarmPreventionRule], createFixedClock(now)).run(
        ruleInput({ hives: [hive(1)], inspections: [inspection(1, inspectedAt, frames(9, 7))] }),
      );
    const early = engine(at('2027-04-22'), '2027-04-21T09:00:00Z');
    const late = engine(at('2027-05-30'), '2027-05-29T09:00:00Z');
    expect(early.failures).toEqual([]);
    expect(late.failures).toEqual([]);
    expect(early.recommendations.map((r) => r.dedupKey)).toEqual([
      'swarm-prevention:hive:hive-1:2027',
    ]);
    expect(late.recommendations.map((r) => r.dedupKey)).toEqual(
      early.recommendations.map((r) => r.dedupKey),
    );
    expect(early.recommendations[0]).toMatchObject({ kind: 'swarm' });
  });

  it('bütün taslaklar şemaya uyar', () => {
    const drafts = [
      ...evaluateAt(swarmPreventionRule, NOW, input()),
      ...evaluateAt(swarmPreventionRule, NOW, oneHive(frames(null, 6))),
      ...evaluateAt(swarmPreventionRule, NOW, { ...input(), ...NO_PROFILE }),
    ];
    expect(drafts).toHaveLength(3);
    for (const draft of drafts)
      expect(recommendationDraftSchema.safeParse(draft).success).toBe(true);
  });

  it('kovansız ve referanssız bağlamda boş döner', () => {
    expect(evaluateAt(swarmPreventionRule, NOW, { ...NO_PROFILE, hives: [] })).toEqual([]);
    expect(evaluateAt(swarmPreventionRule, NOW, { hives: [] })).toEqual([]);
  });
});
