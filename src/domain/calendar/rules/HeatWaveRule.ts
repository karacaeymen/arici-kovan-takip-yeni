import type { Rule } from '../Rule';
import { roundForText, upcomingWeatherWarning } from '../weather-window';

// Sıcak dalgası uyarısı (TODO.md T5.3). Önümüzdeki 3 günde (`WEATHER_WARNING_DAYS`) en yüksek
// sıcaklık 35 °C ya da üstüne çıkacaksa (`WEATHER_THRESHOLDS.heat`) kovanlara gölge ve su
// sağlamayı, havalandırmayı açmayı önerir. Öneri arılığın tamamı içindir; sıcak günden bir gün önce
// başlar, o gün biter (`upcomingWeatherWarning`). Her ayda çalışır. 38 °C ve üstünde öncelik
// yüksektir. `period` ilk sıcak gündür.

/** Bu sıcaklık ve üstünde öncelik yüksektir (°C). */
export const SEVERE_HEAT_TEMPERATURE = 38;

const KEY = 'calendar.rules.weatherHeat';

export const heatWaveRule: Rule = {
  id: 'weather-heat',
  kind: 'general',
  evaluate(context) {
    if (context.hives.length === 0) return [];
    const warning = upcomingWeatherWarning(context, (day) => day.heat);
    const temperature = warning?.day.temperatureMax ?? null;
    if (!warning || temperature === null) return [];
    return [
      {
        hiveId: null,
        period: warning.day.date,
        dueOn: warning.dueOn,
        windowEndsOn: warning.windowEndsOn,
        priority: temperature >= SEVERE_HEAT_TEMPERATURE ? 'high' : 'normal',
        title: { key: `${KEY}.title` },
        reason: { key: `${KEY}.reason`, params: { temperature: roundForText(temperature) } },
      },
    ];
  },
};
