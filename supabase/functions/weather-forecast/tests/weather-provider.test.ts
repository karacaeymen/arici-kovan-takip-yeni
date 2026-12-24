import { assertEquals, assertThrows } from '@std/assert';

import {
  loadWeatherSource,
  resolveWeatherProvider,
  weatherProviderNames,
} from '../providers/weather-provider.ts';

Deno.test('kayıtta open-meteo var ve adıyla kurulur', () => {
  assertEquals(weatherProviderNames(), ['open-meteo']);
  assertEquals(resolveWeatherProvider('open-meteo').name, 'open-meteo');
});

Deno.test('bilinmeyen sağlayıcı adı kayıtlı adlarla birlikte hata verir', () => {
  for (const name of ['met-norway', '', 'toString', '__proto__']) {
    assertThrows(() => resolveWeatherProvider(name), Error, 'Kayıtlı olanlar: open-meteo');
  }
});

Deno.test('hava kaynağı yapılandırmadan okunur: sağlayıcı ve önbellek süresi (ms)', () => {
  const source = loadWeatherSource({
    WEATHER_PROVIDER: 'open-meteo',
    WEATHER_CACHE_TTL_MINUTES: 45,
  });
  assertEquals(source.provider.name, 'open-meteo');
  assertEquals(source.cacheTtlMs, 45 * 60 * 1000);
});

Deno.test('yapılandırmada yanlış sağlayıcı adı açılışta yakalanır', () => {
  assertThrows(
    () => loadWeatherSource({ WEATHER_PROVIDER: 'yok', WEATHER_CACHE_TTL_MINUTES: 60 }),
    Error,
    'Bilinmeyen hava sağlayıcısı',
  );
});
