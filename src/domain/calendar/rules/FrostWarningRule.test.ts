import { createFixedClock } from '../../../lib/clock';
import { evaluateAt, hive, ruleInput } from '../../../test-utils/rule-fixtures';
import { weatherSignals } from '../../../test-utils/weather-fixtures';
import { recommendationDraftSchema } from '../Recommendation';
import type { RuleContextInput } from '../RuleContext';
import { createRuleEngine } from '../RuleEngine';

import { frostWarningRule } from './FrostWarningRule';

// Test profili: kovanlar Mart–Ekim açılır. Bugün 10 Nisan.
const NOW = '2027-04-10T09:00:00Z';
const TODAY = '2027-04-10';
const frost = (temperatureMin: number) => ({ frost: true, temperatureMin });
const input = (weather: RuleContextInput['weather']): Partial<RuleContextInput> => ({
  hives: [hive(1)],
  weather,
});

describe('frostWarningRule', () => {
  it('önümüzdeki günlerde don varsa bir gün önceden kovanları korumayı önerir', () => {
    const weather = weatherSignals(TODAY, [{}, {}, frost(-1.4)]);
    expect(evaluateAt(frostWarningRule, NOW, input(weather))).toEqual([
      {
        hiveId: null,
        period: '2027-04-12',
        dueOn: '2027-04-11',
        windowEndsOn: '2027-04-12',
        priority: 'normal',
        title: { key: 'calendar.rules.weatherFrost.title' },
        reason: { key: 'calendar.rules.weatherFrost.reason', params: { temperature: -1 } },
      },
    ]);
  });

  it('don bugünse öneri bugündür; -3 °C ve altında öncelik yüksek', () => {
    expect(evaluateAt(frostWarningRule, NOW, input(weatherSignals(TODAY, [frost(-3)])))).toEqual([
      expect.objectContaining({ dueOn: TODAY, windowEndsOn: null, priority: 'high' }),
    ]);
    expect(
      evaluateAt(frostWarningRule, NOW, input(weatherSignals(TODAY, [frost(-0.3)])))[0]?.reason,
    ).toEqual({ key: 'calendar.rules.weatherFrost.reason', params: { temperature: 0 } });
  });

  it('yalnızca ilk don günü ve 3 günlük pencere okunur', () => {
    const weather = weatherSignals(TODAY, [{}, frost(-1), frost(-6)]);
    expect(evaluateAt(frostWarningRule, NOW, input(weather))).toEqual([
      expect.objectContaining({ period: '2027-04-11', priority: 'normal' }),
    ]);
    const later = weatherSignals(TODAY, [{}, {}, {}, frost(-5)]);
    expect(evaluateAt(frostWarningRule, NOW, input(later))).toEqual([]);
  });

  it('kovanların açılmadığı aylarda, havasız ya da kovansız bağlamda öneri yok', () => {
    const january = weatherSignals('2027-01-10', [frost(-8)]);
    expect(evaluateAt(frostWarningRule, '2027-01-10T09:00:00Z', input(january))).toEqual([]);
    expect(evaluateAt(frostWarningRule, NOW, input(null))).toEqual([]);
    expect(evaluateAt(frostWarningRule, NOW, input(weatherSignals(TODAY)))).toEqual([]);
    expect(
      evaluateAt(frostWarningRule, NOW, { hives: [], weather: weatherSignals(TODAY, [frost(-2)]) }),
    ).toEqual([]);
    // Sıcaklığı bilinmeyen don işareti öneri üretmez.
    const unknown = weatherSignals(TODAY, [{ frost: true, temperatureMin: null }]);
    expect(evaluateAt(frostWarningRule, NOW, input(unknown))).toEqual([]);
  });

  it('dönem don günüdür; günden güne değişmez ve taslak şemaya uyar', () => {
    const run = (now: string, from: string, overrides: Parameters<typeof weatherSignals>[1]) =>
      createRuleEngine([frostWarningRule], createFixedClock(now)).run(
        ruleInput(input(weatherSignals(from, overrides))),
      );
    const first = run(NOW, TODAY, [{}, {}, frost(-2)]);
    const next = run('2027-04-11T09:00:00Z', '2027-04-11', [{}, frost(-2)]);
    expect(first.recommendations.map((r) => r.dedupKey)).toEqual(
      next.recommendations.map((r) => r.dedupKey),
    );
    expect(first.recommendations[0]).toMatchObject({ kind: 'general', period: '2027-04-12' });
    for (const draft of evaluateAt(
      frostWarningRule,
      NOW,
      input(weatherSignals(TODAY, [frost(-2)])),
    )) {
      expect(recommendationDraftSchema.safeParse(draft).success).toBe(true);
    }
  });
});
