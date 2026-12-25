import { t, type TranslationKey } from '../../../i18n';

// Hava bileşenlerinin ortak değer metinleri (TODO.md T5.2). Bilinmeyen sıcaklık "–" yazılır.

type KeysUnder<P extends string, K = TranslationKey> = K extends `${P}.${infer Name}`
  ? Name
  : never;

export type ConditionName = KeysUnder<'weather.condition'>;
export type WeekdayName = KeysUnder<'weather.weekday'>;

export const temperatureText = (value: number | null) =>
  value === null
    ? t('weather.unknownValue')
    : t('weather.temperature', { value: Math.round(value) });

export const rangeText = (day: { temperatureMax: number | null; temperatureMin: number | null }) =>
  t('weather.range', {
    max: temperatureText(day.temperatureMax),
    min: temperatureText(day.temperatureMin),
  });
