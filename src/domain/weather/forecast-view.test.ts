import { addCalendarDays } from '../treatment/withdrawal-period';
import { daily, forecastResult, hourly } from '../../test-utils/weather-fixtures';

import { toForecastView } from './forecast-view';
import type { CurrentWeather, ForecastResult } from './weather-forecast';

const TODAY = '2027-05-10'; // pazartesi
const NOW = new Date('2027-05-10T09:30:00Z'); // Türkiye'de 12:30

const CURRENT: CurrentWeather = {
  time: '2027-05-10T09:15:00Z',
  temperature: 19,
  apparentTemperature: 18,
  relativeHumidity: 55,
  precipitation: 0,
  weatherCode: 0,
  windSpeed: 8,
  windGusts: 15,
  windDirection: 90,
  isDay: true,
};

function forecast(current: CurrentWeather | null = CURRENT): ForecastResult {
  const result = forecastResult({
    daily: Array.from({ length: 8 }, (_, i) => daily(addCalendarDays(TODAY, i))),
    hourly: Array.from({ length: 48 }, (_, i) =>
      hourly(TODAY, i, { temperature: i, weatherCode: 0 }),
    ),
    fetchedAt: '2027-05-10T09:20:00.000Z',
  });
  return { ...result, forecast: { ...result.forecast, current } };
}

describe('toForecastView', () => {
  it('saatleri ve güncellenme zamanını tahminin saat diliminde verir', () => {
    const view = toForecastView(forecast(), NOW)!;
    expect(view.updatedAt).toEqual({ date: TODAY, clock: '12:20' });
    expect(view.current).toMatchObject({ temperature: 19, condition: 'clear' });
    expect(view.hours).toHaveLength(24);
    expect(view.hours[0]).toMatchObject({ clock: '12:00', temperature: 12, icon: 'weather-sunny' });
    expect(view.hours.find((hour) => hour.clock === '23:00')?.icon).toBe('weather-night');
    expect(view.days).toHaveLength(8);
    expect(view.today).toMatchObject({ date: TODAY, isToday: true, weekday: 'monday' });
    expect(view.days[6]).toMatchObject({ isToday: false, weekday: 'sunday' });
  });

  it('gece yarısından sonra "bugün" UTC değil yerel gündür', () => {
    const view = toForecastView(forecast(), new Date('2027-05-10T21:30:00Z'))!;
    expect(view.today?.date).toBe('2027-05-11');
    expect(view.hours[0]?.clock).toBe('00:00');
  });

  it('eskimiş "şu an" yerine içinde bulunulan saatin tahminini kullanır', () => {
    const view = toForecastView(forecast(), new Date('2027-05-10T12:10:00Z'))!;
    expect(view.current).toMatchObject({ temperature: 15, relativeHumidity: null, windSpeed: 10 });
    expect(toForecastView(forecast(null), NOW)?.current?.temperature).toBe(12);
  });

  it('saatlik tahmin bittiyse yalnızca kalan günler, o da bittiyse null döner', () => {
    const later = toForecastView(forecast(), new Date('2027-05-15T09:00:00Z'))!;
    expect(later).toMatchObject({ current: null, hours: [], today: { date: '2027-05-15' } });
    expect(later.days).toHaveLength(3);
    expect(toForecastView(forecast(), new Date('2027-05-20T09:00:00Z'))).toBeNull();
  });

  it('gün doğumu bilinmiyorsa ve değerler null ise de çalışır', () => {
    const result = forecastResult({
      daily: [daily(TODAY, { sunrise: null, sunset: null, weatherCode: null })],
      hourly: [hourly(TODAY, 12, { weatherCode: null, temperature: null })],
    });
    const view = toForecastView(result, NOW)!;
    expect(view.current).toMatchObject({ temperature: null, condition: 'unknown' });
    expect(view.today?.condition).toBe('unknown');
  });
});
