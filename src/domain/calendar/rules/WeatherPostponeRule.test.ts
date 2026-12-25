import { createFixedClock } from '../../../lib/clock';
import { apiary, evaluateAt, hive, ruleInput } from '../../../test-utils/rule-fixtures';
import {
  COLD_DAY,
  RAINY_DAY,
  weatherSignals,
  WINDY_DAY,
} from '../../../test-utils/weather-fixtures';
import { recommendationDraftSchema } from '../Recommendation';
import type { RuleContextInput } from '../RuleContext';
import { createRuleEngine } from '../RuleEngine';

import { weatherPostponeRule } from './WeatherPostponeRule';

// Test profili: kovanlar Mart–Ekim açılır. Bugün 10 Mayıs.
const NOW = '2027-05-10T09:00:00Z';
const TODAY = '2027-05-10';
const HIVES = { hives: [hive(1), hive(2)] };

const withWeather = (
  weather: RuleContextInput['weather'],
  overrides: Partial<RuleContextInput> = {},
): Partial<RuleContextInput> => ({ ...HIVES, weather, ...overrides });

describe('weatherPostponeRule', () => {
  it('bugün yağış varsa kovan açmayı ilk uygun güne bırakmayı önerir', () => {
    const weather = weatherSignals(TODAY, [RAINY_DAY, RAINY_DAY]);
    expect(evaluateAt(weatherPostponeRule, NOW, withWeather(weather))).toEqual([
      {
        hiveId: null,
        period: TODAY,
        dueOn: '2027-05-12',
        windowEndsOn: null,
        priority: 'normal',
        title: { key: 'calendar.rules.weatherPostpone.title' },
        reason: { key: 'calendar.rules.weatherPostpone.rain' },
      },
    ]);
  });

  it('gerekçe ilk engeli değerleriyle söyler', () => {
    const reasonFor = (day: typeof COLD_DAY) =>
      evaluateAt(weatherPostponeRule, NOW, withWeather(weatherSignals(TODAY, [day])))[0]?.reason;
    expect(reasonFor(COLD_DAY)).toEqual({
      key: 'calendar.rules.weatherPostpone.cold',
      params: { temperature: 12, minTemperature: 15 },
    });
    expect(reasonFor(WINDY_DAY)).toEqual({
      key: 'calendar.rules.weatherPostpone.wind',
      params: { wind: 31 },
    });
    expect(reasonFor({ ...COLD_DAY, inspectionBlockers: ['rain', 'cold'] })).toEqual({
      key: 'calendar.rules.weatherPostpone.rain',
    });
    // Engel değeri olmadan gelirse (hesaplanan sinyalde olmaz) genel metin kullanılır.
    expect(reasonFor({ ...WINDY_DAY, inspectionWind: null })).toEqual({
      key: 'calendar.rules.weatherPostpone.rain',
    });
  });

  it('tahminde uygun gün yoksa bugün önerir, pencere tahminin son günüdür', () => {
    const weather = weatherSignals(TODAY, Array(8).fill(RAINY_DAY));
    expect(evaluateAt(weatherPostponeRule, NOW, withWeather(weather))).toEqual([
      expect.objectContaining({
        dueOn: TODAY,
        windowEndsOn: '2027-05-17',
        title: { key: 'calendar.rules.weatherPostpone.titleNoSuitableDay' },
      }),
    ]);
    const onlyToday = weatherSignals(TODAY, [RAINY_DAY], 1);
    expect(evaluateAt(weatherPostponeRule, NOW, withWeather(onlyToday))).toEqual([
      expect.objectContaining({ dueOn: TODAY, windowEndsOn: null }),
    ]);
  });

  it('bugün uygunsa ya da bilinmiyorsa öneri yok', () => {
    expect(evaluateAt(weatherPostponeRule, NOW, withWeather(weatherSignals(TODAY)))).toEqual([]);
    const unknown = weatherSignals(TODAY, [{ inspectionSuitable: null }]);
    expect(evaluateAt(weatherPostponeRule, NOW, withWeather(unknown))).toEqual([]);
  });

  it('tahminde bugün yoksa, hava yoksa ya da kovan yoksa öneri yok', () => {
    const fromTomorrow = weatherSignals('2027-05-11', [RAINY_DAY]);
    expect(evaluateAt(weatherPostponeRule, NOW, withWeather(fromTomorrow))).toEqual([]);
    expect(evaluateAt(weatherPostponeRule, NOW, withWeather(null))).toEqual([]);
    const rainy = weatherSignals(TODAY, [RAINY_DAY]);
    expect(evaluateAt(weatherPostponeRule, NOW, withWeather(rainy, { hives: [] }))).toEqual([]);
  });

  it('dünkü tahmin bugünden itibaren okunur', () => {
    const weather = weatherSignals('2027-05-09', [{}, RAINY_DAY]);
    expect(evaluateAt(weatherPostponeRule, NOW, withWeather(weather))).toEqual([
      expect.objectContaining({ period: TODAY, dueOn: '2027-05-11' }),
    ]);
  });

  it('kovanların açılmadığı aylarda çalışmaz', () => {
    const at = (day: string) =>
      evaluateAt(
        weatherPostponeRule,
        `${day}T09:00:00Z`,
        withWeather(weatherSignals(day, [RAINY_DAY])),
      );
    expect(at('2027-02-10')).toEqual([]);
    expect(at('2027-03-10')).toHaveLength(1);
    expect(at('2027-10-10')).toHaveLength(1);
    expect(at('2027-11-10')).toEqual([]);
    // Profil yoksa ülke geneli: Nisan–Ekim.
    const noProfile = { apiary: apiary({ climateProfileCode: null }), reference: {} };
    const march = weatherSignals('2027-03-10', [RAINY_DAY]);
    expect(
      evaluateAt(weatherPostponeRule, '2027-03-10T09:00:00Z', withWeather(march, noProfile)),
    ).toEqual([]);
  });

  it('her kötü gün ayrı dönemdir; taslak şemaya uyar', () => {
    const run = (day: string) =>
      createRuleEngine([weatherPostponeRule], createFixedClock(`${day}T09:00:00Z`)).run(
        ruleInput({ ...HIVES, weather: weatherSignals(day, [RAINY_DAY]) }),
      );
    expect(run('2027-05-10').recommendations.map((r) => r.dedupKey)).toEqual([
      `weather-postpone:apiary:${ruleInput().apiary.id}:2027-05-10`,
    ]);
    expect(run('2027-05-11').recommendations[0]).toMatchObject({
      kind: 'inspection',
      period: '2027-05-11',
    });
    for (const draft of evaluateAt(
      weatherPostponeRule,
      NOW,
      withWeather(weatherSignals(TODAY, Array(8).fill(COLD_DAY))),
    )) {
      expect(recommendationDraftSchema.safeParse(draft).success).toBe(true);
    }
  });
});
