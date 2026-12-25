import { WEATHER_THRESHOLDS } from '../../weather/weather-signals';
import type { DayWeatherSignal } from '../../weather/weather-signals';
import type { RecommendationDraft } from '../Recommendation';
import type { Rule } from '../Rule';
import { seasonCalendar } from '../season';
import { roundForText, weatherDaysFrom } from '../weather-window';

// Kovan açmayı erteleme (TODO.md T5.3). Bugün hava kovan açmaya uygun değilse (yağış, soğuk ya da
// rüzgâr; `computeWeatherSignals`) denetim ve kovan işlerini tahmindeki ilk uygun güne bırakmayı
// önerir. Öneri arılığın tamamı içindir ve günü o uygun gündür; tahminde uygun gün yoksa öneri
// bugündür, pencere tahminin son günüdür ve başlık bunu söyler.
//
// Yalnızca kovanların açıldığı aylarda (`seasonCalendar(...).activeMonths`) ve arılıkta aktif kovan
// varken çalışır; kışın kovan zaten açılmaz. Bugünün uygunluğu bilinmiyorsa (`null`) öneri yoktur.
// Gerekçe ilk engeli söyler (yağış, soğuk, rüzgâr sırasıyla).
// `period` bugündür: her kötü gün ayrı bir olaydır; ertesi gün öneri kendiliğinden kalkar.

const KEY = 'calendar.rules.weatherPostpone';

function reasonOf(day: DayWeatherSignal): NonNullable<RecommendationDraft['reason']> {
  const blocker = day.inspectionBlockers[0];
  if (blocker === 'cold' && day.inspectionTemperature !== null) {
    return {
      key: `${KEY}.cold`,
      params: {
        temperature: roundForText(day.inspectionTemperature),
        minTemperature: WEATHER_THRESHOLDS.inspectionMinTemperature,
      },
    };
  }
  if (blocker === 'wind' && day.inspectionWind !== null) {
    return { key: `${KEY}.wind`, params: { wind: roundForText(day.inspectionWind) } };
  }
  return { key: `${KEY}.rain` };
}

export const weatherPostponeRule: Rule = {
  id: 'weather-postpone',
  kind: 'inspection',
  evaluate(context) {
    if (context.hives.length === 0) return [];
    const calendar = seasonCalendar(context.reference.climateProfile?.data ?? null);
    if (!calendar.activeMonths.includes(context.month)) return [];

    const [today, ...later] = weatherDaysFrom(context);
    if (!today || today.date !== context.today || today.inspectionSuitable !== false) return [];
    const next = later.find((day) => day.inspectionSuitable === true);
    const lastDay = later[later.length - 1]?.date ?? null;

    return [
      {
        hiveId: null,
        period: context.today,
        dueOn: next?.date ?? context.today,
        windowEndsOn: next ? null : lastDay,
        priority: 'normal',
        title: { key: next ? `${KEY}.title` : `${KEY}.titleNoSuitableDay` },
        reason: reasonOf(today),
      },
    ];
  },
};
