import { createFixedClock } from '../../../lib/clock';
import {
  apiary,
  climateProfile,
  evaluateAt,
  hive,
  queen,
  ruleInput,
} from '../../../test-utils/rule-fixtures';
import type { Queen } from '../../entities/queen';
import type { ClimateProfile } from '../../reference/climate-profile';
import type { RuleContextInput } from '../RuleContext';
import { recommendationDraftSchema } from '../Recommendation';
import { createRuleEngine } from '../RuleEngine';

import { QUEEN_REPLACEMENT_AGE_YEARS, queenAgeRule as rule } from './QueenAgeRule';

const at = (day: string) => `${day}T09:00:00Z`;

/** 1 numaralı kovanda 2026-04-01'de verilmiş kraliçe; varsayılan profilde pencere Mart–Ağustos. */
const withQueen = (overrides: Partial<Queen> = {}): Partial<RuleContextInput> => ({
  hives: [hive(1)],
  queens: [queen(1, '2026-04-01', overrides)],
});
const withProfile = (input: Partial<RuleContextInput>, data: Partial<ClimateProfile>) => ({
  ...input,
  reference: { climateProfiles: [climateProfile(data)] },
});

describe('QueenAgeRule', () => {
  it('kimliği, türü ve yaş sınırı', () => {
    expect(rule).toMatchObject({ id: 'queen-replacement', kind: 'queen' });
    expect(QUEEN_REPLACEMENT_AGE_YEARS).toBe(2);
  });

  it('2 yaşındaki kraliçe için aktif mevsimde düşük öncelikli değişim önerir', () => {
    expect(evaluateAt(rule, at('2027-04-10'), withQueen({ birthYear: 2025 }))).toEqual([
      {
        hiveId: 'hive-1',
        period: '2027-queen-1-2026-04-01',
        dueOn: '2027-03-01',
        windowEndsOn: '2027-08-31',
        priority: 'low',
        title: { key: 'calendar.rules.queenReplacement.title', params: { hiveNumber: 1 } },
        reason: { key: 'calendar.rules.queenReplacement.age', params: { birthYear: 2025, age: 2 } },
      },
    ]);
  });

  it('3 yaş ve üstünde öncelik normal', () => {
    expect(evaluateAt(rule, at('2027-04-10'), withQueen({ birthYear: 2024 }))[0]).toMatchObject({
      priority: 'normal',
      reason: { params: { birthYear: 2024, age: 3 } },
    });
  });

  it('genç ya da doğum yılı bilinmeyen kraliçe için öneri yok', () => {
    expect(evaluateAt(rule, at('2027-04-10'), withQueen({ birthYear: 2026 }))).toEqual([]);
    expect(evaluateAt(rule, at('2027-04-10'), withQueen({ birthYear: null }))).toEqual([]);
  });

  it('şu anki kraliçesi olmayan kovan atlanır', () => {
    expect(evaluateAt(rule, at('2027-04-10'), { hives: [hive(1)] })).toEqual([]);
    const ended = withQueen({ birthYear: 2024, endedOn: '2027-01-10', endReason: 'died' });
    expect(evaluateAt(rule, at('2027-04-10'), ended)).toEqual([]);
  });

  it('14 gün önce görünür, sonbahar bakımından önceki ayın sonunda kaybolur', () => {
    const input = withQueen({ birthYear: 2025 });
    expect(evaluateAt(rule, at('2027-02-14'), input)).toEqual([]);
    expect(evaluateAt(rule, at('2027-02-15'), input)).toHaveLength(1);
    expect(evaluateAt(rule, at('2027-08-31'), input)).toHaveLength(1);
    expect(evaluateAt(rule, at('2027-09-01'), input)).toEqual([]);
    expect(evaluateAt(rule, at('2027-12-20'), input)).toEqual([]);
  });

  it('yaş pencerenin yılına göre hesaplanır', () => {
    // Mevsim Ocak'ta başlıyor: Aralık sonunda ertesi yılın penceresi görünür.
    const input = withProfile(withQueen({ birthYear: 2025 }), { firstInspectionMonth: 1 });
    expect(evaluateAt(rule, at('2026-12-17'), input)).toEqual([]);
    expect(evaluateAt(rule, at('2026-12-18'), input)[0]).toMatchObject({
      period: '2027-queen-1-2026-04-01',
      dueOn: '2027-01-01',
      priority: 'low',
      reason: { params: { age: 2 } },
    });
  });

  it('profil yoksa ülke geneli pencere: Nisan–Ağustos', () => {
    const input = {
      ...withQueen({ birthYear: 2024 }),
      apiary: apiary({ climateProfileCode: null }),
    };
    expect(evaluateAt(rule, at('2027-03-17'), input)).toEqual([]);
    expect(evaluateAt(rule, at('2027-03-18'), input)[0]).toMatchObject({
      dueOn: '2027-04-01',
      windowEndsOn: '2027-08-31',
    });
  });

  it('profilde sonbahar bakımı boşsa son ana akımın ertesi ayından türetilir', () => {
    const input = withProfile(withQueen({ birthYear: 2024 }), { autumnCareStartMonth: null });
    expect(evaluateAt(rule, at('2027-07-31'), input)[0]?.windowEndsOn).toBe('2027-07-31');
    expect(evaluateAt(rule, at('2027-08-01'), input)).toEqual([]);
  });

  it('dönem gün değişse de aynı kalır; yeni kraliçe yeni dönem açar', () => {
    const run = (now: string, input: Partial<RuleContextInput>) =>
      createRuleEngine([rule], createFixedClock(now)).run(ruleInput(input)).recommendations;
    const old = withQueen({ birthYear: 2024 });
    const [march] = run(at('2027-03-05'), old);
    const [july] = run(at('2027-07-20'), old);
    expect(july?.dedupKey).toBe(march?.dedupKey);
    expect(run(at('2028-03-05'), old)[0]?.period).toBe('2028-queen-1-2026-04-01');

    const replaced = {
      hives: [hive(1)],
      queens: [
        queen(1, '2026-04-01', { birthYear: 2024, endedOn: '2027-05-01', endReason: 'replaced' }),
        queen(1, '2027-05-01', { birthYear: 2027 }),
      ],
    };
    expect(run(at('2027-07-20'), replaced)).toEqual([]);
  });

  it('taslaklar şemaya uyar ve motor hata yazmaz', () => {
    const input = ruleInput({
      hives: [hive(1), hive(2), hive(3)],
      queens: [
        queen(1, '2026-04-01', { birthYear: 2025 }),
        queen(2, '2025-05-01', { birthYear: 2023 }),
        queen(3, '2026-06-01', { birthYear: 2026 }),
      ],
    });
    const now = at('2027-05-10');
    const drafts = evaluateAt(rule, now, input);
    expect(drafts.map((draft) => [draft.hiveId, draft.priority])).toEqual([
      ['hive-1', 'low'],
      ['hive-2', 'normal'],
    ]);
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
