import { createFixedClock } from '../../lib/clock';
import { IDS } from '../../test-utils/domain-fixtures';
import { daily, forecastResult } from '../../test-utils/weather-fixtures';

import type { CachedForecast } from './weatherForecastCache';
import { createWeatherSignalService } from './WeatherSignalService';

const RESULT = forecastResult({
  fetchedAt: '2027-05-10T06:00:00.000Z',
  daily: [daily('2027-05-10', { temperatureMin: -1 }), daily('2027-05-11')],
});

function setup(cached: CachedForecast | null, now = '2027-05-10T09:00:00Z') {
  const getCached = jest.fn((_apiaryId: string) => cached);
  const clock = createFixedClock(now);
  return {
    getCached,
    clock,
    service: createWeatherSignalService({ weather: { getCached }, clock }),
  };
}

describe('WeatherSignalService', () => {
  it('arılığın son tahmininden sinyal üretir', () => {
    const { service, getCached } = setup({ result: RESULT, savedAt: RESULT.fetchedAt });
    const signals = service.signalsFor(IDS.apiary);
    expect(getCached).toHaveBeenCalledWith(IDS.apiary);
    expect(signals?.days.map((d) => [d.date, d.frost])).toEqual([
      ['2027-05-10', true],
      ['2027-05-11', false],
    ]);
  });

  it('tahmin yoksa ya da çok eskiyse null', () => {
    expect(setup(null).service.signalsFor(IDS.apiary)).toBeNull();
    const old = setup({ result: RESULT, savedAt: RESULT.fetchedAt }, '2027-05-11T07:00:00Z');
    expect(old.service.signalsFor(IDS.apiary)).toBeNull();
  });

  it('saati her çağrıda okur', () => {
    const { service, clock } = setup({ result: RESULT, savedAt: RESULT.fetchedAt });
    clock.set('2027-05-11T05:00:00Z');
    expect(service.signalsFor(IDS.apiary)?.days.map((d) => d.date)).toEqual(['2027-05-11']);
  });
});
