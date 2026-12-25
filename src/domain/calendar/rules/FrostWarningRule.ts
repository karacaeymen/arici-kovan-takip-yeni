import type { Rule } from '../Rule';
import { seasonCalendar } from '../season';
import { roundForText, upcomingWeatherWarning } from '../weather-window';

// Don uyarısı (TODO.md T5.3). Önümüzdeki 3 günde (`WEATHER_WARNING_DAYS`) en düşük sıcaklık 0 °C
// ya da altına inecekse (`WEATHER_THRESHOLDS.frost`) kovanları korumayı önerir: girişi daraltmak,
// kovan açmamak, yemi kontrol etmek. Öneri arılığın tamamı içindir; don gününden bir gün önce
// başlar, don günü biter (`upcomingWeatherWarning`).
//
// Yalnızca kovanların açıldığı aylarda (`seasonCalendar(...).activeMonths`) çalışır: kışın don
// olağandır, asıl tehlike sezon başladıktan sonraki geç dondur. -3 °C ve altında öncelik yüksektir.
// `period` don günüdür.

/** Bu sıcaklık ve altında öncelik yüksektir (°C). */
export const SEVERE_FROST_TEMPERATURE = -3;

const KEY = 'calendar.rules.weatherFrost';

export const frostWarningRule: Rule = {
  id: 'weather-frost',
  kind: 'general',
  evaluate(context) {
    if (context.hives.length === 0) return [];
    const calendar = seasonCalendar(context.reference.climateProfile?.data ?? null);
    if (!calendar.activeMonths.includes(context.month)) return [];
    const warning = upcomingWeatherWarning(context, (day) => day.frost);
    const temperature = warning?.day.temperatureMin ?? null;
    if (!warning || temperature === null) return [];
    return [
      {
        hiveId: null,
        period: warning.day.date,
        dueOn: warning.dueOn,
        windowEndsOn: warning.windowEndsOn,
        priority: temperature <= SEVERE_FROST_TEMPERATURE ? 'high' : 'normal',
        title: { key: `${KEY}.title` },
        reason: { key: `${KEY}.reason`, params: { temperature: roundForText(temperature) } },
      },
    ];
  },
};
