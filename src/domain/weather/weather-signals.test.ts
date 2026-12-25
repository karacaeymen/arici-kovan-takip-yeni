import { daily, forecastResult, hourly } from '../../test-utils/weather-fixtures';

import { forecastResultSchema } from './weather-forecast';
import {
  computeWeatherSignals,
  forecastAgeHours,
  MAX_FORECAST_AGE_HOURS,
  signalsBetween,
} from './weather-signals';

const NOW = new Date('2027-05-10T10:00:00Z');
const FETCHED = '2027-05-10T09:00:00.000Z';

const signals = (options: Parameters<typeof forecastResult>[0], now = NOW) =>
  computeWeatherSignals(forecastResult({ fetchedAt: FETCHED, ...options }), now);

const day = (options: Parameters<typeof forecastResult>[0], date = '2027-05-10') =>
  signals(options)?.days.find((d) => d.date === date);

describe('computeWeatherSignals', () => {
  it('uygun günü uyarısız döndürür; günler bugünden başlar ve sıralıdır', () => {
    const result = signals({
      daily: [daily('2027-05-11'), daily('2027-05-09'), daily('2027-05-10')],
    });
    expect(result?.fetchedAt).toBe(FETCHED);
    expect(result?.days.map((d) => d.date)).toEqual(['2027-05-10', '2027-05-11']);
    expect(result?.days[0]).toEqual({
      date: '2027-05-10',
      temperatureMin: 10,
      temperatureMax: 22,
      windGustsMax: 25,
      inspectionSuitable: true,
      inspectionBlockers: [],
      inspectionSource: 'daily',
      inspectionTemperature: 22,
      inspectionWind: 12,
      frost: false,
      heat: false,
      strongWind: false,
    });
  });

  it('günlük tahminde yağış, soğuk ve rüzgâr kovan açmayı engeller', () => {
    expect(day({ daily: [daily('2027-05-10', { precipitationSum: 1 })] })).toMatchObject({
      inspectionSuitable: false,
      inspectionBlockers: ['rain'],
    });
    expect(
      day({ daily: [daily('2027-05-10', { precipitationProbabilityMax: 60 })] }),
    ).toMatchObject({ inspectionBlockers: ['rain'] });
    expect(
      day({
        daily: [daily('2027-05-10', { precipitationSum: 0.9, precipitationProbabilityMax: 59 })],
      }),
    ).toMatchObject({ inspectionSuitable: true });
    expect(day({ daily: [daily('2027-05-10', { temperatureMax: 14.9 })] })).toMatchObject({
      inspectionSuitable: false,
      inspectionBlockers: ['cold'],
      inspectionTemperature: 14.9,
    });
    expect(day({ daily: [daily('2027-05-10', { windSpeedMax: 25 })] })).toMatchObject({
      inspectionBlockers: ['wind'],
      inspectionWind: 25,
    });
    expect(
      day({
        daily: [daily('2027-05-10', { windSpeedMax: 40, temperatureMax: 8, precipitationSum: 5 })],
      }),
    ).toMatchObject({ inspectionBlockers: ['rain', 'cold', 'wind'] });
  });

  it('bilinmeyen değer engel sayılmaz; sıcaklık bilinmiyorsa uygunluk bilinmez', () => {
    const unknown = {
      temperatureMax: null,
      precipitationSum: null,
      precipitationProbabilityMax: null,
      windSpeedMax: null,
    };
    expect(day({ daily: [daily('2027-05-10', unknown)] })).toMatchObject({
      inspectionSuitable: null,
      inspectionBlockers: [],
    });
    expect(day({ daily: [daily('2027-05-10', { ...unknown, windSpeedMax: 30 })] })).toMatchObject({
      inspectionSuitable: false,
      inspectionBlockers: ['wind'],
    });
  });

  it('saatlik tahmin varsa 10:00–16:00 arasında uygun bir saat yeterlidir', () => {
    // Gün boyu yağışlı görünse de öğleden sonra iki saat kuru ve ılık.
    const rainyDay = daily('2027-05-10', { precipitationSum: 6, precipitationProbabilityMax: 90 });
    const result = day({
      daily: [rainyDay],
      hourly: [
        hourly('2027-05-10', 9, { temperature: 25 }),
        hourly('2027-05-10', 10, { precipitationProbability: 80 }),
        hourly('2027-05-10', 13, { temperature: 19, windSpeed: 14 }),
        hourly('2027-05-10', 14, { temperature: 21 }),
        hourly('2027-05-10', 17, { temperature: 25 }),
      ],
    });
    expect(result).toMatchObject({
      inspectionSource: 'hourly',
      inspectionSuitable: true,
      inspectionBlockers: [],
      inspectionTemperature: 19,
      inspectionWind: 14,
    });
  });

  it('saatlik tahminde hiçbir saat uygun değilse en az engelli saatin nedenleri döner', () => {
    const result = day({
      daily: [daily('2027-05-10')],
      hourly: [
        hourly('2027-05-10', 10, { temperature: 12, precipitation: 0.4 }),
        hourly('2027-05-10', 11, { temperature: 13 }),
        hourly('2027-05-10', 12, { temperature: 18, precipitation: 0.2, windSpeed: 30 }),
        // Gece saatleri hesaba girmez.
        hourly('2027-05-10', 22, { temperature: 30 }),
      ],
    });
    expect(result).toMatchObject({
      inspectionSource: 'hourly',
      inspectionSuitable: false,
      inspectionBlockers: ['cold'],
      inspectionTemperature: 13,
    });
  });

  it('sıcaklığı bilinmeyen saat yalnızca başka saat yoksa kullanılır', () => {
    expect(
      day({
        daily: [daily('2027-05-10')],
        hourly: [
          hourly('2027-05-10', 10, { temperature: null }),
          hourly('2027-05-10', 11, { temperature: 10 }),
        ],
      }),
    ).toMatchObject({ inspectionSuitable: null });
    expect(
      day({
        daily: [daily('2027-05-10')],
        hourly: [hourly('2027-05-10', 10, { temperature: null, windSpeed: null })],
      }),
    ).toMatchObject({ inspectionSuitable: null, inspectionBlockers: [] });
  });

  it('don, sıcak dalgası ve kuvvetli rüzgâr eşikleri', () => {
    const result = signals({
      daily: [
        daily('2027-05-10', { temperatureMin: 0 }),
        daily('2027-05-11', { temperatureMin: 0.1, temperatureMax: 35 }),
        daily('2027-05-12', { temperatureMax: 34.9, windGustsMax: 60 }),
        daily('2027-05-13', { windGustsMax: 59.9, temperatureMin: null, temperatureMax: null }),
      ],
    });
    expect(result?.days.map(({ frost, heat, strongWind }) => [frost, heat, strongWind])).toEqual([
      [true, false, false],
      [false, true, false],
      [false, false, true],
      [false, false, false],
    ]);
  });

  it('tahmin yoksa, çok eskiyse ya da bugünden sonraki gün kalmadıysa sinyal yok', () => {
    expect(computeWeatherSignals(null, NOW)).toBeNull();
    expect(signals({ daily: [daily('2027-05-09')] })).toBeNull();
    expect(signals({ daily: [] })).toBeNull();
    const old = new Date(Date.parse(FETCHED) + MAX_FORECAST_AGE_HOURS * 3_600_000);
    expect(signals({ daily: [daily('2027-05-11')] }, old)).not.toBeNull();
    expect(signals({ daily: [daily('2027-05-11')] }, new Date(old.getTime() + 1))).toBeNull();
  });

  it('sonuç dondurulmuştur', () => {
    const result = signals({ daily: [daily('2027-05-10')] });
    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(result?.days)).toBe(true);
    expect(Object.isFrozen(result?.days[0])).toBe(true);
  });
});

describe('forecastAgeHours ve signalsBetween', () => {
  it('yaşı saat olarak verir', () => {
    expect(forecastAgeHours(FETCHED, NOW)).toBe(1);
  });

  it('iki gün arasını (dahil) seçer', () => {
    const result = signals({
      daily: ['2027-05-10', '2027-05-11', '2027-05-12', '2027-05-13'].map((d) => daily(d)),
    })!;
    expect(signalsBetween(result, '2027-05-11', '2027-05-12').map((d) => d.date)).toEqual([
      '2027-05-11',
      '2027-05-12',
    ]);
  });
});

describe('forecastResultSchema', () => {
  it('fikstür yanıtı şemaya uyar; eksik alan reddedilir', () => {
    const result = forecastResult({
      daily: [daily('2027-05-10')],
      hourly: [hourly('2027-05-10', 12)],
    });
    expect(forecastResultSchema.safeParse(result).success).toBe(true);
    const { forecast: _forecast, ...withoutForecast } = result;
    expect(forecastResultSchema.safeParse(withoutForecast).success).toBe(false);
  });
});
