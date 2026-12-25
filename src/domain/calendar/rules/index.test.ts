import tr from '../../../i18n/tr.json';
import { createFixedClock } from '../../../lib/clock';
import {
  climateProfile,
  feeding,
  hive,
  inspection,
  nectarFlow,
  queen,
  ruleInput,
  treatment,
  treatmentProduct,
  varroaSample,
} from '../../../test-utils/rule-fixtures';
import {
  COLD_DAY,
  RAINY_DAY,
  weatherSignals,
  WINDY_DAY,
} from '../../../test-utils/weather-fixtures';
import type { DayWeatherSignal } from '../../weather/weather-signals';
import type { RuleContextInput } from '../RuleContext';
import { assertValidRules, createRuleEngine } from '../RuleEngine';
import { addCalendarDays } from '../../treatment/withdrawal-period';

import { ruleRegistry } from '.';

// Kayıt testi (TODO.md T4.5, T5.3): 17 kural kayıtlı ve geçerli; bir yıl boyunca çeşitli kovanlarla
// çalıştırıldığında hiçbir kural hata vermez, ürettikleri her çeviri anahtarı `tr.json`'da vardır
// ve metindeki her `{{değişken}}` öneride verilir. Tersine, `calendar.rules` altındaki her metin
// en az bir kez üretilir (kullanılmayan metin kalmaz).

const messages = (tr as { calendar: { rules: Record<string, Record<string, string>> } }).calendar
  .rules;
const textOf = (key: string): string | undefined => {
  const [, , group, name] = key.split('.');
  return group && name ? messages[group]?.[name] : undefined;
};
const paramsIn = (text: string) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((match) => match[1]);

const UNSUITABLE: readonly Partial<DayWeatherSignal>[] = [RAINY_DAY, COLD_DAY, WINDY_DAY];

/**
 * Bugün kovan açmaya uygun olmayan (günün ayına göre yağış, soğuk ya da rüzgâr), sonraki günlerde
 * don, sıcak ve kuvvetli rüzgâr bekleyen hava. Her dördüncü günde tahminde uygun gün yoktur.
 */
function scenarioWeather(today: string) {
  const dayOfMonth = Number(today.slice(8, 10));
  const unsuitable = UNSUITABLE[dayOfMonth % 3]!;
  if (dayOfMonth % 4 === 0) return weatherSignals(today, Array(8).fill(RAINY_DAY));
  return weatherSignals(today, [
    unsuitable,
    { frost: true, temperatureMin: -4 },
    { heat: true, temperatureMax: 36, strongWind: true, windGustsMax: 85 },
  ]);
}

/** `today`'e göre kurulmuş, bütün kuralları ve metinleri tetikleyen altı kovanlı arılık. */
function scenario(today: string, profile: 'full' | 'none' | 'sparse'): RuleContextInput {
  const day = (offset: number) => addCalendarDays(today, offset);
  const at = (offset: number) => `${day(offset)}T09:00:00Z`;
  const reference = {
    climateProfiles: [
      profile === 'sparse'
        ? climateProfile({
            criticalSpringMonths: [],
            firstInspectionMonth: null,
            autumnCareStartMonth: null,
            winteringStartMonth: null,
          })
        : climateProfile(),
    ],
    nectarFlows: [
      nectarFlow('kestane'),
      nectarFlow('ihlamur', { name: 'Ihlamur', honeyType: null, startMonth: 7, endMonth: 7 }),
      nectarFlow('puren', { name: 'Püren', startMonth: 8, endMonth: 9 }),
      nectarFlow('kekik', { name: 'Kekik', startMonth: 5, reviewStatus: 'expert_review_required' }),
    ],
    treatmentProducts: [
      treatmentProduct('serit', { treatmentDays: { min: 28, max: 42 } }),
      treatmentProduct('tutsu', { treatmentDays: { min: 21, max: 21 } }),
    ],
  };
  const base = ruleInput().apiary;
  return ruleInput({
    apiary: profile === 'none' ? { ...base, climateProfileCode: null } : base,
    reference: profile === 'none' ? {} : reference,
    weather: scenarioWeather(today),
    hives: [hive(1), hive(2), hive(3), hive(4), hive(5), hive(6)],
    inspections: [
      inspection(1, at(-20), {
        id: `i1-${day(-20)}`,
        queenStatus: 'queenless',
        ...varroaSample(15),
      }),
      inspection(2, at(-25), { id: `i2-${day(-25)}`, queenStatus: 'not_seen', beeFrames: 9 }),
      inspection(3, at(-3), { id: `i3-${day(-3)}`, beeFrames: 11, broodFrames: 7 }),
      inspection(5, at(-2), { id: `i5-${day(-2)}`, broodFrames: 7 }),
      inspection(6, at(-5), { id: `i6-${day(-5)}`, beeFrames: 8 }),
    ],
    treatments: [
      treatment(2, day(-40), { id: `t2-${day(-40)}`, productCode: 'serit' }),
      treatment(3, day(-45), { id: `t3-${day(-45)}`, productCode: 'bilinmeyen' }),
      treatment(5, day(-30), { id: `t5-${day(-30)}`, productCode: 'tutsu' }),
      treatment(4, day(-60), { id: `t4-${day(-60)}`, endedOn: day(-50), withdrawalDays: 70 }),
    ],
    feedings: [],
    queens: [
      queen(2, day(-400), { id: `q2-${day(-400)}`, birthYear: Number(today.slice(0, 4)) - 2 }),
      queen(3, day(-900), { id: `q3-${day(-900)}`, birthYear: Number(today.slice(0, 4)) - 4 }),
    ],
  });
}

describe('kural kaydı', () => {
  it('17 kural kayıtlı; kimlikler ve türler geçerli, tekrar yok', () => {
    expect(ruleRegistry).toHaveLength(17);
    expect(() => assertValidRules(ruleRegistry)).not.toThrow();
    expect(new Set(ruleRegistry.map((rule) => rule.id)).size).toBe(17);
  });

  it("bir yıl boyunca hata vermez; metinler tr.json'da ve değişkenleri öneride", () => {
    const produced = new Set<string>();
    const ruleIds = new Set<string>();
    for (let offset = 0; offset < 366; offset += 3) {
      const today = addCalendarDays('2027-01-01', offset);
      for (const profile of ['full', 'none', 'sparse'] as const) {
        const engine = createRuleEngine(ruleRegistry, createFixedClock(`${today}T09:00:00Z`));
        const result = engine.run(scenario(today, profile));
        expect(result.failures).toEqual([]);
        for (const recommendation of result.recommendations) {
          ruleIds.add(recommendation.ruleId);
          for (const message of [recommendation.title, recommendation.reason]) {
            if (!message) continue;
            const text = textOf(message.key);
            expect({ key: message.key, text }).toEqual({
              key: message.key,
              text: expect.any(String),
            });
            for (const param of paramsIn(text!)) {
              expect({ key: message.key, param, given: param! in message.params }).toEqual({
                key: message.key,
                param,
                given: true,
              });
            }
            produced.add(message.key);
          }
        }
      }
    }
    expect([...ruleIds].sort()).toEqual(ruleRegistry.map((rule) => rule.id).sort());
    const defined = Object.entries(messages).flatMap(([group, texts]) =>
      Object.keys(texts).map((name) => `calendar.rules.${group}.${name}`),
    );
    expect(defined.filter((key) => !produced.has(key))).toEqual([]);
  });

  it('beslenmiş kovanlar besleme önerisini kapatır', () => {
    const today = '2027-09-05';
    const input = scenario(today, 'full');
    const fed = {
      ...input,
      feedings: input.hives.map((h) => feeding(h.number, today)),
    };
    const ids = (value: RuleContextInput) =>
      createRuleEngine(ruleRegistry, createFixedClock(`${today}T09:00:00Z`))
        .run(value)
        .recommendations.map((recommendation) => recommendation.ruleId);
    expect(ids(input)).toContain('autumn-feeding');
    expect(ids(fed)).not.toContain('autumn-feeding');
  });
});
