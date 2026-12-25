// WMO 4677 hava kodu → görünen durum ve ikon (TODO.md T5.2). Kodlar Open-Meteo'nun kullandığı alt
// kümedir. Metin `tr.json` → `weather.condition.<condition>`'dadır; ikon adı Material Community
// Icons'tandır. Bilinmeyen kod ve `null` "bilinmiyor" olur.

const CONDITIONS = {
  clear: { codes: [0], icon: 'weather-sunny' },
  mostlyClear: { codes: [1], icon: 'weather-sunny' },
  partlyCloudy: { codes: [2], icon: 'weather-partly-cloudy' },
  cloudy: { codes: [3], icon: 'weather-cloudy' },
  fog: { codes: [45, 48], icon: 'weather-fog' },
  drizzle: { codes: [51, 53, 55], icon: 'weather-rainy' },
  freezingRain: { codes: [56, 57, 66, 67], icon: 'weather-snowy-rainy' },
  rain: { codes: [61, 63], icon: 'weather-rainy' },
  heavyRain: { codes: [65], icon: 'weather-pouring' },
  snow: { codes: [71, 73, 75, 77], icon: 'weather-snowy' },
  showers: { codes: [80, 81, 82], icon: 'weather-pouring' },
  snowShowers: { codes: [85, 86], icon: 'weather-snowy-heavy' },
  thunderstorm: { codes: [95], icon: 'weather-lightning-rainy' },
  hailstorm: { codes: [96, 99], icon: 'weather-hail' },
  unknown: { codes: [], icon: 'cloud-question-outline' },
} as const satisfies Record<string, { codes: readonly number[]; icon: string }>;

export type WeatherCondition = keyof typeof CONDITIONS;
export type WeatherIcon =
  (typeof CONDITIONS)[WeatherCondition]['icon'] | 'weather-night' | 'weather-night-partly-cloudy';

export interface ConditionView {
  condition: WeatherCondition;
  icon: WeatherIcon;
}

const BY_CODE = new Map<number, WeatherCondition>(
  (Object.keys(CONDITIONS) as WeatherCondition[]).flatMap((condition) =>
    CONDITIONS[condition].codes.map((code) => [code, condition] as const),
  ),
);

/** `isDay` yalnızca açık ve az bulutlu havanın ikonunu değiştirir; bilinmiyorsa gündüz sayılır. */
export function weatherConditionOf(
  code: number | null,
  isDay: boolean | null = null,
): ConditionView {
  const condition = (code === null ? undefined : BY_CODE.get(code)) ?? 'unknown';
  const icon = CONDITIONS[condition].icon;
  if (isDay !== false) return { condition, icon };
  if (icon === 'weather-sunny') return { condition, icon: 'weather-night' };
  if (icon === 'weather-partly-cloudy') return { condition, icon: 'weather-night-partly-cloudy' };
  return { condition, icon };
}
