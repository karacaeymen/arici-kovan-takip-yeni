import type { Rule } from '../Rule';
import { roundForText, upcomingWeatherWarning } from '../weather-window';

// Kuvvetli rüzgâr uyarısı (TODO.md T5.3). Önümüzdeki 3 günde (`WEATHER_WARNING_DAYS`) rüzgâr
// hamlesi 60 km/sa ya da üstüne çıkacaksa (`WEATHER_THRESHOLDS.strongGust`) kovan kapaklarını
// bağlamayı ya da üstüne ağırlık koymayı önerir. Öneri arılığın tamamı içindir; rüzgârlı günden bir
// gün önce başlar, o gün biter (`upcomingWeatherWarning`). Her ayda çalışır. 80 km/sa ve üstünde
// öncelik yüksektir. `period` ilk rüzgârlı gündür.

/** Bu hamle hızı ve üstünde öncelik yüksektir (km/sa). */
export const SEVERE_GUST = 80;

const KEY = 'calendar.rules.weatherWind';

export const strongWindRule: Rule = {
  id: 'weather-wind',
  kind: 'general',
  evaluate(context) {
    if (context.hives.length === 0) return [];
    const warning = upcomingWeatherWarning(context, (day) => day.strongWind);
    const gust = warning?.day.windGustsMax ?? null;
    if (!warning || gust === null) return [];
    return [
      {
        hiveId: null,
        period: warning.day.date,
        dueOn: warning.dueOn,
        windowEndsOn: warning.windowEndsOn,
        priority: gust >= SEVERE_GUST ? 'high' : 'normal',
        title: { key: `${KEY}.title` },
        reason: { key: `${KEY}.reason`, params: { gust: roundForText(gust) } },
      },
    ];
  },
};
