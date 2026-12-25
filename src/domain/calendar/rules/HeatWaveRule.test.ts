import { evaluateAt, hive } from '../../../test-utils/rule-fixtures';
import { weatherSignals } from '../../../test-utils/weather-fixtures';
import { recommendationDraftSchema } from '../Recommendation';
import type { RuleContextInput } from '../RuleContext';

import { heatWaveRule } from './HeatWaveRule';

const NOW = '2027-07-20T09:00:00Z';
const TODAY = '2027-07-20';
const heat = (temperatureMax: number) => ({ heat: true, temperatureMax });
const input = (weather: RuleContextInput['weather']): Partial<RuleContextInput> => ({
  hives: [hive(1)],
  weather,
});

describe('heatWaveRule', () => {
  it('önümüzdeki günlerde sıcak dalgası varsa gölge ve su önerir', () => {
    expect(evaluateAt(heatWaveRule, NOW, input(weatherSignals(TODAY, [{}, heat(36.6)])))).toEqual([
      {
        hiveId: null,
        period: '2027-07-21',
        dueOn: TODAY,
        windowEndsOn: '2027-07-21',
        priority: 'normal',
        title: { key: 'calendar.rules.weatherHeat.title' },
        reason: { key: 'calendar.rules.weatherHeat.reason', params: { temperature: 37 } },
      },
    ]);
  });

  it('38 °C ve üstünde öncelik yüksek; her ayda çalışır', () => {
    expect(evaluateAt(heatWaveRule, NOW, input(weatherSignals(TODAY, [heat(38)])))).toEqual([
      expect.objectContaining({ priority: 'high', dueOn: TODAY, windowEndsOn: null }),
    ]);
    const january = weatherSignals('2027-01-10', [heat(35)]);
    expect(evaluateAt(heatWaveRule, '2027-01-10T09:00:00Z', input(january))).toHaveLength(1);
  });

  it('3 günden sonrası, havasız, kovansız ya da değeri bilinmeyen gün öneri üretmez', () => {
    expect(
      evaluateAt(heatWaveRule, NOW, input(weatherSignals(TODAY, [{}, {}, {}, heat(40)]))),
    ).toEqual([]);
    expect(evaluateAt(heatWaveRule, NOW, input(null))).toEqual([]);
    expect(
      evaluateAt(heatWaveRule, NOW, { hives: [], weather: weatherSignals(TODAY, [heat(40)]) }),
    ).toEqual([]);
    const unknown = weatherSignals(TODAY, [{ heat: true, temperatureMax: null }]);
    expect(evaluateAt(heatWaveRule, NOW, input(unknown))).toEqual([]);
  });

  it('taslak şemaya uyar', () => {
    for (const draft of evaluateAt(
      heatWaveRule,
      NOW,
      input(weatherSignals(TODAY, [{}, {}, heat(39)])),
    )) {
      expect(recommendationDraftSchema.safeParse(draft).success).toBe(true);
    }
  });
});
