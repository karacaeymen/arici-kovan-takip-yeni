import { assertEquals, assertRejects } from '@std/assert';

import {
  buildOpenMeteoUrl,
  createOpenMeteoProvider,
  OPEN_METEO_FORECAST_URL,
} from '../providers/open-meteo.provider.ts';
import { type ForecastRequest, weatherForecastSchema } from '../providers/weather-provider.ts';
import fixture from './fixtures/open-meteo-forecast.json' with { type: 'json' };

// Fixture: Open-Meteo'nun `timeformat=unixtime` yanıt biçiminde, Ankara (39,9 / 32,9),
// 2026-12-24 12:00 (Türkiye) itibarıyla 48 saat + 8 gün.
const request: ForecastRequest = {
  latitude: 39.9,
  longitude: 32.9,
  timezone: 'Europe/Istanbul',
  hours: 48,
  days: 8,
};

function stubFetch(response: () => Response) {
  const urls: string[] = [];
  const doFetch: typeof fetch = (input) => {
    urls.push(String(input));
    return Promise.resolve(response());
  };
  return { doFetch, urls };
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

Deno.test('istek adresi: nokta, saat dilimi, kapsam, metrik birimler ve değişkenler', () => {
  const url = new URL(buildOpenMeteoUrl(OPEN_METEO_FORECAST_URL, request));
  assertEquals(url.origin + url.pathname, 'https://api.open-meteo.com/v1/forecast');
  const params = Object.fromEntries(url.searchParams);
  assertEquals(params.latitude, '39.9');
  assertEquals(params.longitude, '32.9');
  assertEquals(params.timezone, 'Europe/Istanbul');
  assertEquals(params.forecast_hours, '48');
  assertEquals(params.forecast_days, '8');
  assertEquals(params.timeformat, 'unixtime');
  assertEquals(params.temperature_unit, 'celsius');
  assertEquals(params.wind_speed_unit, 'kmh');
  assertEquals(params.precipitation_unit, 'mm');
  assertEquals(
    params.hourly,
    'temperature_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,wind_gusts_10m',
  );
  assertEquals(params.daily?.split(',').includes('sunrise'), true);
  assertEquals(params.current?.split(',').includes('is_day'), true);
  assertEquals(params.apikey, undefined);
});

Deno.test('Open-Meteo yanıtı sağlayıcıdan bağımsız biçime çevrilir', async () => {
  const { doFetch, urls } = stubFetch(() => json(fixture));
  const provider = createOpenMeteoProvider({ fetch: doFetch });
  const forecast = await provider.fetchForecast(request);

  assertEquals(provider.name, 'open-meteo');
  assertEquals(urls.length, 1);
  assertEquals(weatherForecastSchema.safeParse(forecast).success, true);
  assertEquals(forecast.timezone, 'Europe/Istanbul');
  assertEquals(forecast.utcOffsetSeconds, 10800);
  assertEquals(forecast.current, {
    time: '2026-12-24T09:00:00.000Z',
    temperature: 4.6,
    apparentTemperature: 0.9,
    relativeHumidity: 71,
    precipitation: 0,
    weatherCode: 3,
    windSpeed: 11.5,
    windGusts: 24.8,
    windDirection: 252,
    isDay: true,
  });

  assertEquals(forecast.hourly.length, 48);
  assertEquals(forecast.hourly[0]?.time, '2026-12-24T09:00:00.000Z');
  assertEquals(forecast.hourly[47]?.time, '2026-12-26T08:00:00.000Z');
  assertEquals(forecast.hourly[6], {
    time: '2026-12-24T15:00:00.000Z',
    temperature: fixture.hourly.temperature_2m[6] ?? null,
    precipitationProbability: 80,
    precipitation: 0.6,
    weatherCode: 61,
    windSpeed: fixture.hourly.wind_speed_10m[6] ?? null,
    windGusts: fixture.hourly.wind_gusts_10m[6] ?? null,
  });

  assertEquals(
    forecast.daily.map((day) => day.date),
    [
      '2026-12-24',
      '2026-12-25',
      '2026-12-26',
      '2026-12-27',
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
    ],
  );
  assertEquals(forecast.daily[0], {
    date: '2026-12-24',
    weatherCode: 61,
    temperatureMax: 6.1,
    temperatureMin: -1.2,
    precipitationSum: 2.4,
    precipitationProbabilityMax: 85,
    windSpeedMax: 14.8,
    windGustsMax: 31,
    sunrise: '2026-12-24T04:22:00.000Z',
    sunset: '2026-12-24T13:51:00.000Z',
  });
  // Sağlayıcının vermediği değer null kalır
  assertEquals(forecast.daily[7]?.precipitationProbabilityMax, null);
});

Deno.test('eksik değişkenler ve current yokluğu null olur', async () => {
  const { current: _current, ...rest } = fixture;
  const partial = { ...rest, hourly: { time: fixture.hourly.time.slice(0, 2) } };
  const { doFetch } = stubFetch(() => json(partial));
  const forecast = await createOpenMeteoProvider({ fetch: doFetch }).fetchForecast(request);
  assertEquals(forecast.current, null);
  assertEquals(forecast.hourly[1], {
    time: '2026-12-24T10:00:00.000Z',
    temperature: null,
    precipitationProbability: null,
    precipitation: null,
    weatherCode: null,
    windSpeed: null,
    windGusts: null,
  });
});

Deno.test('HTTP hatasında Open-Meteo nedeniyle reddedilir', async () => {
  const { doFetch } = stubFetch(() =>
    json({ error: true, reason: 'Latitude must be in range' }, 400),
  );
  await assertRejects(
    () => createOpenMeteoProvider({ fetch: doFetch }).fetchForecast(request),
    Error,
    'Open-Meteo 400: Latitude must be in range',
  );
});

Deno.test('beklenmeyen biçimdeki yanıt reddedilir', async () => {
  for (const body of [{ hourly: 'yok' }, null, { ...fixture, daily: { time: ['bugün'] } }]) {
    const { doFetch } = stubFetch(() => json(body));
    await assertRejects(
      () => createOpenMeteoProvider({ fetch: doFetch }).fetchForecast(request),
      Error,
      'beklenen biçimde değil',
    );
  }
});

Deno.test('JSON olmayan hata yanıtı da reddedilir', async () => {
  const { doFetch } = stubFetch(() => new Response('Bad Gateway', { status: 502 }));
  await assertRejects(
    () => createOpenMeteoProvider({ fetch: doFetch }).fetchForecast(request),
    Error,
    'Open-Meteo 502',
  );
});

Deno.test('zaman aşımında istek iptal edilir', async () => {
  const hanging: typeof fetch = (_input, init) =>
    new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () =>
        reject(new DOMException('iptal', 'AbortError')),
      );
    });
  await assertRejects(
    () => createOpenMeteoProvider({ fetch: hanging, timeoutMs: 5 }).fetchForecast(request),
    DOMException,
  );
});
