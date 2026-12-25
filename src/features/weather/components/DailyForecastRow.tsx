import type { IconName } from '../../../components/ui/Button/Button';
import { ListItem } from '../../../components/ui/ListItem/ListItem';
import { t } from '../../../i18n';

import { type ConditionName, rangeText, type WeekdayName } from './weatherTexts';

// Günlük tahmin satırı (TODO.md T5.2): gün, hava, yağış olasılığı, rüzgâr ve sıcaklık aralığı.

export interface DailyForecastRowProps {
  weekday: WeekdayName;
  isToday: boolean;
  temperatureMax: number | null;
  temperatureMin: number | null;
  precipitationProbabilityMax: number | null;
  windSpeedMax: number | null;
  condition: ConditionName;
  icon: IconName;
}

export function DailyForecastRow(day: DailyForecastRowProps) {
  const details = [
    t(`weather.condition.${day.condition}`),
    day.precipitationProbabilityMax === null
      ? null
      : t('weather.rainChance', { value: Math.round(day.precipitationProbabilityMax) }),
    day.windSpeedMax === null
      ? null
      : t('weather.windMax', { value: Math.round(day.windSpeedMax) }),
  ];
  return (
    <ListItem
      icon={day.icon}
      title={day.isToday ? t('weather.today') : t(`weather.weekday.${day.weekday}`)}
      subtitle={details.filter(Boolean).join(' · ')}
      value={rangeText(day)}
    />
  );
}
