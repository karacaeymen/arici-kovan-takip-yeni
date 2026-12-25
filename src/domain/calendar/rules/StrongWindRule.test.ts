import { evaluateAt, hive } from '../../../test-utils/rule-fixtures';
import { weatherSignals } from '../../../test-utils/weather-fixtures';
import { recommendationDraftSchema } from '../Recommendation';
import type { RuleContextInput } from '../RuleContext';

import { strongWindRule } from './StrongWindRule';

const NOW = '2027-11-20T09:00:00Z';
const TODAY = '2027-11-20';
const gusty = (windGustsMax: number) => ({ strongWind: true, windGustsMax });
const input = (weather: RuleContextInput['weather']): Partial<RuleContextInput> => ({
  hives: [hive(1)],
  weather,
});

describe('strongWindRule', () => {
  it('önümüzdeki günlerde kuvvetli rüzgâr varsa kapakları sabitlemeyi önerir', () => {
    expect(
      evaluateAt(strongWindRule, NOW, input(weatherSignals(TODAY, [{}, {}, gusty(64.5)]))),
    ).toEqual([
      {
        hiveId: null,
        period: '2027-11-22',
        dueOn: '2027-11-21',
        windowEndsOn: '2027-11-22',
        priority: 'normal',
        title: { key: 'calendar.rules.weatherWind.title' },
        reason: { key: 'calendar.rules.weatherWind.reason', params: { gust: 65 } },
      },
    ]);
  });

  it('80 km/sa ve üstünde öncelik yüksek; kışın da çalışır', () => {
    expect(evaluateAt(strongWindRule, NOW, input(weatherSignals(TODAY, [gusty(80)])))).toEqual([
      expect.objectContaining({ priority: 'high', dueOn: TODAY, windowEndsOn: null }),
    ]);
  });

  it('3 günden sonrası, havasız, kovansız ya da değeri bilinmeyen gün öneri üretmez', () => {
    expect(
      evaluateAt(strongWindRule, NOW, input(weatherSignals(TODAY, [{}, {}, {}, gusty(90)]))),
    ).toEqual([]);
    expect(evaluateAt(strongWindRule, NOW, input(null))).toEqual([]);
    expect(
      evaluateAt(strongWindRule, NOW, { hives: [], weather: weatherSignals(TODAY, [gusty(90)]) }),
    ).toEqual([]);
    const unknown = weatherSignals(TODAY, [{ strongWind: true, windGustsMax: null }]);
    expect(evaluateAt(strongWindRule, NOW, input(unknown))).toEqual([]);
  });

  it('taslak şemaya uyar', () => {
    for (const draft of evaluateAt(
      strongWindRule,
      NOW,
      input(weatherSignals(TODAY, [gusty(70)])),
    )) {
      expect(recommendationDraftSchema.safeParse(draft).success).toBe(true);
    }
  });
});
