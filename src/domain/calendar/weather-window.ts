import { type CalendarDate, compareCalendarDates } from '../shared/timestamps';
import { addCalendarDays } from '../treatment/withdrawal-period';
import type { DayWeatherSignal } from '../weather/weather-signals';

import type { RuleContext } from './RuleContext';
import { laterOf } from './season';

// Hava kurallarının ortak hesabı (TODO.md T5.3). Saf fonksiyonlar.
//
// Uyarı kuralları (don, sıcak, rüzgâr) bugünden başlayan `WEATHER_WARNING_DAYS` günlük tahmine
// bakar. Uyarının günü ilk eşik aşan gündür; öneri o günden bir gün önce (bugünden önce olamaz)
// başlar ve o gün biter: arıcı hazırlığı bir gün önceden yapar. `period` uyarının günüdür; tahmin
// değişip uyarının günü kayarsa eski öneri kalkar, yenisi gelir.

/** Uyarı kurallarının bugünden itibaren baktığı gün sayısı (bugün dahil). */
export const WEATHER_WARNING_DAYS = 3;

/** Bağlamın bugünden başlayan hava günleri (bugünden önceki günler atılır); hava yoksa boş. */
export function weatherDaysFrom(context: RuleContext): readonly DayWeatherSignal[] {
  return (context.weather?.days ?? []).filter(
    (day) => compareCalendarDates(day.date, context.today) >= 0,
  );
}

export interface WeatherWarning {
  day: DayWeatherSignal;
  dueOn: CalendarDate;
  windowEndsOn: CalendarDate | null;
}

/** Önümüzdeki `WEATHER_WARNING_DAYS` günde `matches`'i sağlayan ilk gün ve önerinin günleri. */
export function upcomingWeatherWarning(
  context: RuleContext,
  matches: (day: DayWeatherSignal) => boolean,
): WeatherWarning | null {
  const last = addCalendarDays(context.today, WEATHER_WARNING_DAYS - 1);
  const day = weatherDaysFrom(context).find(
    (candidate) => compareCalendarDates(candidate.date, last) <= 0 && matches(candidate),
  );
  if (!day) return null;
  const dueOn = laterOf(addCalendarDays(day.date, -1), context.today);
  return { day, dueOn, windowEndsOn: dueOn === day.date ? null : day.date };
}

/** Metne yazılacak tam sayı (`-0` yerine `0`). */
export const roundForText = (value: number): number => Math.round(value) || 0;
