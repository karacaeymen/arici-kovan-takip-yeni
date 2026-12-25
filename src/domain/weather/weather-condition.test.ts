import tr from '../../i18n/tr.json';

import { weatherConditionOf } from './weather-condition';

// Open-Meteo'nun belgelediği WMO kodlarının tamamı.
const CODES = [
  0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86,
  95, 96, 99,
];

describe('weatherConditionOf', () => {
  it('bilinen her kodun durumu ve Türkçe metni var', () => {
    for (const code of CODES) {
      const { condition } = weatherConditionOf(code);
      expect(condition).not.toBe('unknown');
      expect(tr.weather.condition[condition]).toBeTruthy();
    }
  });

  it.each([
    [0, 'clear', 'weather-sunny'],
    [3, 'cloudy', 'weather-cloudy'],
    [48, 'fog', 'weather-fog'],
    [63, 'rain', 'weather-rainy'],
    [67, 'freezingRain', 'weather-snowy-rainy'],
    [75, 'snow', 'weather-snowy'],
    [95, 'thunderstorm', 'weather-lightning-rainy'],
    [99, 'hailstorm', 'weather-hail'],
  ])('%i → %s', (code, condition, icon) => {
    expect(weatherConditionOf(code)).toEqual({ condition, icon });
  });

  it('bilinmeyen kod ve null güvenli yedeğe düşer', () => {
    const unknown = { condition: 'unknown', icon: 'cloud-question-outline' };
    expect(weatherConditionOf(null)).toEqual(unknown);
    expect(weatherConditionOf(42)).toEqual(unknown);
    expect(tr.weather.condition.unknown).toBeTruthy();
  });

  it('gece yalnızca açık ve az bulutlu havanın ikonu değişir', () => {
    expect(weatherConditionOf(0, false).icon).toBe('weather-night');
    expect(weatherConditionOf(2, false).icon).toBe('weather-night-partly-cloudy');
    expect(weatherConditionOf(63, false).icon).toBe('weather-rainy');
    expect(weatherConditionOf(0, null).icon).toBe('weather-sunny');
  });
});
