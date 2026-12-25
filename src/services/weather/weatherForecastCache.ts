import { z } from 'zod';

import { type ForecastResult, forecastResultSchema } from '../../domain/weather/weather-forecast';

// Son hava tahmininin telefonda saklandığı yer (TODO.md T5.2). Her arılığın en son alınan tahmini
// `expo-sqlite/kv-store`'da tutulur; çevrimdışıyken ekran ve takvim kuralları bunu okur. Tahmin
// senkronlanan bir kayıt değildir, sunucuya gitmez; yerel veritabanı şemasına da girmez.
//
// Arılıkların listesi ayrı bir anahtardadır; `clear` (çıkışta) yalnızca bu listeyi okuyarak hepsini
// siler. Okunamayan ya da şemaya uymayan kayıt yok sayılır.

const PREFIX = 'weather-forecast/v1';
const INDEX_KEY = `${PREFIX}/index`;
const entryKey = (apiaryId: string) => `${PREFIX}/apiary/${apiaryId}`;

const cachedForecastSchema = z.object({
  result: forecastResultSchema,
  /** Tahminin telefona kaydedildiği an. */
  savedAt: z.string(),
});

export type CachedForecast = z.infer<typeof cachedForecastSchema>;

/** Anahtar-değer saklama (gerçekte `expo-sqlite/kv-store`, testte bellek). */
export interface ForecastStorage {
  getItemSync(key: string): string | null;
  setItemSync(key: string, value: string): void;
  removeItemSync(key: string): unknown;
}

function parseJson<T>(raw: string | null, schema: z.ZodType<T>): T | null {
  if (raw === null) return null;
  try {
    const parsed = schema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function createWeatherForecastCache(storage: ForecastStorage) {
  const listeners = new Set<() => void>();
  // Aynı arılık için aynı nesne döner (useSyncExternalStore); yazınca yenilenir.
  const memory = new Map<string, CachedForecast | null>();

  const index = (): string[] =>
    parseJson(storage.getItemSync(INDEX_KEY), z.array(z.string())) ?? [];
  const writeIndex = (ids: string[]) => {
    if (ids.length === 0) storage.removeItemSync(INDEX_KEY);
    else storage.setItemSync(INDEX_KEY, JSON.stringify(ids));
  };
  const notify = () => listeners.forEach((listener) => listener());

  return {
    /** Arılığın son tahmini; yoksa `null`. */
    get(apiaryId: string): CachedForecast | null {
      if (!memory.has(apiaryId)) {
        memory.set(
          apiaryId,
          parseJson(storage.getItemSync(entryKey(apiaryId)), cachedForecastSchema),
        );
      }
      return memory.get(apiaryId) ?? null;
    },

    save(apiaryId: string, result: ForecastResult, savedAt: string): CachedForecast {
      const entry: CachedForecast = { result, savedAt };
      storage.setItemSync(entryKey(apiaryId), JSON.stringify(entry));
      const ids = index();
      if (!ids.includes(apiaryId)) writeIndex([...ids, apiaryId]);
      memory.set(apiaryId, entry);
      notify();
      return entry;
    },

    remove(apiaryId: string): void {
      storage.removeItemSync(entryKey(apiaryId));
      writeIndex(index().filter((id) => id !== apiaryId));
      memory.set(apiaryId, null);
      notify();
    },

    /** Bütün tahminleri siler (oturum kapanınca). */
    clear(): void {
      for (const id of index()) storage.removeItemSync(entryKey(id));
      storage.removeItemSync(INDEX_KEY);
      memory.clear();
      notify();
    },

    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export type WeatherForecastCache = ReturnType<typeof createWeatherForecastCache>;

/** Testler için bellekte saklama. */
export function createMemoryForecastStorage(): ForecastStorage & { keys(): string[] } {
  const items = new Map<string, string>();
  return {
    getItemSync: (key) => items.get(key) ?? null,
    setItemSync: (key, value) => {
      items.set(key, value);
    },
    removeItemSync: (key) => items.delete(key),
    keys: () => [...items.keys()].sort(),
  };
}
