import { createFixedClock } from '../../../lib/clock';
import {
  apiary,
  evaluateAt,
  hive,
  inspection,
  queen,
  ruleInput,
} from '../../../test-utils/rule-fixtures';
import type { Inspection, QueenStatus } from '../../entities/inspection';
import type { Queen } from '../../entities/queen';
import type { RuleContextInput } from '../RuleContext';
import { recommendationDraftSchema } from '../Recommendation';
import { createRuleEngine } from '../RuleEngine';

import { FOLLOW_UP_DAYS, NOT_SEEN_RECHECK_DAYS, queenlessRule as rule } from './QueenlessRule';

const at = (day: string) => `${day}T09:00:00Z`;
/** Denetim; kimlik `dönem` olarak geçerli olsun diye saatsiz. */
const inspected = (day: string, queenStatus: QueenStatus | null, number = 1): Inspection =>
  inspection(number, at(day), { id: `inspection-${number}-${day}`, queenStatus });

const records = (inspections: Inspection[], queens: Queen[] = []): Partial<RuleContextInput> => ({
  hives: [hive(1)],
  inspections,
  queens,
});

describe('QueenlessRule', () => {
  it('kimliği, türü ve süreleri', () => {
    expect(rule).toMatchObject({ id: 'queenless-follow-up', kind: 'queen' });
    expect([NOT_SEEN_RECHECK_DAYS, FOLLOW_UP_DAYS]).toEqual([7, 30]);
  });

  it('kraliçesiz kovana hemen kraliçe ya da yumurtalı çerçeve verilmesini önerir', () => {
    expect(
      evaluateAt(rule, at('2027-05-10'), records([inspected('2027-05-10', 'queenless')])),
    ).toEqual([
      {
        hiveId: 'hive-1',
        period: 'inspection-1-2027-05-10',
        dueOn: '2027-05-10',
        windowEndsOn: '2027-06-09',
        priority: 'high',
        title: { key: 'calendar.rules.queenlessFollowUp.title', params: { hiveNumber: 1 } },
        reason: {
          key: 'calendar.rules.queenlessFollowUp.queenless',
          params: { inspectedOn: '2027-05-10' },
        },
      },
    ]);
  });

  it('kraliçe görülmediyse bir hafta sonra yeniden kontrol önerir', () => {
    expect(
      evaluateAt(rule, at('2027-05-10'), records([inspected('2027-05-10', 'not_seen')]))[0],
    ).toMatchObject({
      dueOn: '2027-05-17',
      windowEndsOn: '2027-06-09',
      priority: 'normal',
      reason: {
        key: 'calendar.rules.queenlessFollowUp.notSeen',
        params: { inspectedOn: '2027-05-10' },
      },
    });
  });

  it('denetimden 30 gün sonra öneri kaybolur', () => {
    const input = records([inspected('2027-05-10', 'queenless')]);
    expect(evaluateAt(rule, at('2027-06-09'), input)).toHaveLength(1);
    expect(evaluateAt(rule, at('2027-06-10'), input)).toEqual([]);
  });

  it('kraliçe ya da yumurta görüldüyse ya da durum yazılmadıysa öneri yok', () => {
    for (const status of ['seen', 'eggs_seen', null] as const) {
      expect(
        evaluateAt(rule, at('2027-05-12'), records([inspected('2027-05-10', status)])),
      ).toEqual([]);
    }
  });

  it('yalnızca en yeni denetime bakar', () => {
    const resolved = records([
      inspected('2027-05-01', 'queenless'),
      inspected('2027-05-08', 'eggs_seen'),
    ]);
    expect(evaluateAt(rule, at('2027-05-12'), resolved)).toEqual([]);

    const latest = records([inspected('2027-05-01', 'seen'), inspected('2027-05-08', 'queenless')]);
    expect(evaluateAt(rule, at('2027-05-12'), latest)).toEqual([
      expect.objectContaining({ period: 'inspection-1-2027-05-08', dueOn: '2027-05-08' }),
    ]);
  });

  it('denetim günü ya da sonrasında kraliçe verildiyse öneri yok', () => {
    const inspections = [inspected('2027-05-10', 'queenless')];
    const withQueen = (introducedOn: string, overrides: Partial<Queen> = {}) =>
      evaluateAt(rule, at('2027-05-20'), records(inspections, [queen(1, introducedOn, overrides)]));
    expect(withQueen('2027-05-15')).toEqual([]);
    expect(withQueen('2027-05-10')).toEqual([]);
    expect(withQueen('2026-04-01')).toHaveLength(1);
    // Sonradan verilen kraliçe kaydı kapandıysa kovanın şu anki kraliçesi yoktur.
    expect(withQueen('2027-05-15', { endedOn: '2027-05-18', endReason: 'died' })).toHaveLength(1);
  });

  it('iklim profili kullanılmaz: profil yokken de, kışın da önerir', () => {
    const input = {
      ...records([inspected('2027-12-05', 'queenless')]),
      apiary: apiary({ climateProfileCode: null }),
    };
    expect(evaluateAt(rule, at('2027-12-06'), input)).toHaveLength(1);
  });

  it('dönem denetimin kimliğidir, günden güne değişmez', () => {
    const input = ruleInput(records([inspected('2027-05-10', 'not_seen')]));
    const run = (now: string) =>
      createRuleEngine([rule], createFixedClock(now)).run(input).recommendations;
    const [first] = run(at('2027-05-10'));
    const [later] = run(at('2027-06-01'));
    expect(first?.dedupKey).toBe(later?.dedupKey);
    expect(first?.dueOn).toBe(later?.dueOn);
  });

  it('taslaklar şemaya uyar ve motor hata yazmaz', () => {
    const input = ruleInput({
      hives: [hive(1), hive(2), hive(3)],
      inspections: [
        inspected('2027-05-10', 'queenless', 1),
        inspected('2027-05-11', 'not_seen', 2),
        inspected('2027-05-11', 'seen', 3),
      ],
    });
    const now = at('2027-05-12');
    const drafts = evaluateAt(rule, now, input);
    expect(drafts.map((draft) => draft.hiveId)).toEqual(['hive-1', 'hive-2']);
    for (const draft of drafts)
      expect(recommendationDraftSchema.safeParse(draft).success).toBe(true);

    const result = createRuleEngine([rule], createFixedClock(now)).run(input);
    expect(result.failures).toEqual([]);
    expect(result.recommendations).toHaveLength(2);
  });

  it('kovan ve referans verisi yoksa boş döner', () => {
    expect(evaluateAt(rule, at('2027-05-12'), { reference: {} })).toEqual([]);
  });
});
