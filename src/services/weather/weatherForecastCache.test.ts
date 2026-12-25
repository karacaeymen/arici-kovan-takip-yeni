import { IDS } from '../../test-utils/domain-fixtures';
import { daily, forecastResult } from '../../test-utils/weather-fixtures';

import { createMemoryForecastStorage, createWeatherForecastCache } from './weatherForecastCache';

const RESULT = forecastResult({ daily: [daily('2027-05-10')] });
const SAVED = '2027-05-10T09:30:00.000Z';
const ENTRY_KEY = `weather-forecast/v1/apiary/${IDS.apiary}`;

describe('weatherForecastCache', () => {
  it('kaydeder, yeni bir örnekte de okur ve aynı nesneyi döndürür', () => {
    const storage = createMemoryForecastStorage();
    createWeatherForecastCache(storage).save(IDS.apiary, RESULT, SAVED);

    const cache = createWeatherForecastCache(storage);
    expect(cache.get(IDS.apiary)).toEqual({ result: RESULT, savedAt: SAVED });
    expect(cache.get(IDS.apiary)).toBe(cache.get(IDS.apiary));
    expect(storage.keys()).toEqual([ENTRY_KEY, 'weather-forecast/v1/index']);
  });

  it('okunamayan ya da şemaya uymayan kayıt yok sayılır', () => {
    const storage = createMemoryForecastStorage();
    storage.setItemSync(ENTRY_KEY, '{bozuk');
    expect(createWeatherForecastCache(storage).get(IDS.apiary)).toBeNull();
    storage.setItemSync(ENTRY_KEY, JSON.stringify({ result: { stale: 'evet' }, savedAt: SAVED }));
    expect(createWeatherForecastCache(storage).get(IDS.apiary)).toBeNull();
  });

  it('remove tek arılığı, clear hepsini siler', () => {
    const storage = createMemoryForecastStorage();
    const cache = createWeatherForecastCache(storage);
    cache.save(IDS.apiary, RESULT, SAVED);
    cache.save(IDS.hive, { ...RESULT, apiaryId: IDS.hive }, SAVED);
    cache.save(IDS.hive, { ...RESULT, apiaryId: IDS.hive }, SAVED);

    cache.remove(IDS.apiary);
    expect(cache.get(IDS.apiary)).toBeNull();
    expect(cache.get(IDS.hive)).not.toBeNull();
    expect(storage.keys()).toEqual([
      'weather-forecast/v1/apiary/' + IDS.hive,
      'weather-forecast/v1/index',
    ]);

    cache.remove(IDS.hive);
    expect(storage.keys()).toEqual([]);

    cache.save(IDS.apiary, RESULT, SAVED);
    cache.clear();
    expect(storage.keys()).toEqual([]);
    expect(createWeatherForecastCache(storage).get(IDS.apiary)).toBeNull();
  });
});
