import type { WeatherView } from '../features/weather/hooks/useWeather';

/** `useWeather` sonucu (TODO.md T5.2): 10 Mayıs 2027 pazartesi, açık, 19 °C, güncel tahmin. */
export function weatherView(overrides: Partial<WeatherView> = {}): WeatherView {
  const today = {
    date: '2027-05-10',
    weekday: 'monday' as const,
    isToday: true,
    temperatureMax: 22,
    temperatureMin: 9.6,
    precipitationProbabilityMax: 10,
    windSpeedMax: 12,
    condition: 'mostlyClear' as const,
    icon: 'weather-sunny' as const,
  };
  return {
    view: {
      updatedAt: { date: '2027-05-10', clock: '12:20' },
      current: {
        temperature: 19.2,
        apparentTemperature: 18,
        relativeHumidity: 55,
        precipitation: 0.2,
        windSpeed: 8,
        windGusts: 15,
        condition: 'clear',
        icon: 'weather-sunny',
      },
      today,
      hours: [
        {
          time: '2027-05-10T09:00:00Z',
          clock: '12:00',
          temperature: 19,
          precipitationProbability: 40,
          condition: 'rain',
          icon: 'weather-rainy',
        },
      ],
      days: [
        today,
        {
          ...today,
          date: '2027-05-11',
          weekday: 'tuesday',
          isToday: false,
          temperatureMin: null,
          precipitationProbabilityMax: null,
          windSpeedMax: null,
          condition: 'unknown',
          icon: 'cloud-question-outline',
        },
      ],
    },
    status: 'unavailable',
    stale: false,
    refreshing: false,
    refresh: jest.fn(async () => {}),
    ...overrides,
  };
}
