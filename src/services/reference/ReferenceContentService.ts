import type { ReferenceContentClient } from '../../data/api/reference-content.client';
import type { CachedReferenceItem, ReferenceCacheRepository } from '../../data/repositories';
import type { Clock } from '../../lib/clock';

// Referans içerik servisi (TODO.md T4.1): sunucudaki manifesti (tablo → sürüm) telefondaki
// önbellekle karşılaştırır, yalnızca sürümü değişen tabloları indirir; sunucudan kalkan
// tabloları önbellekten siler. Uygulama her zaman önbellekten okur, çevrimdışıyken de çalışır.

export interface ReferenceRefreshResult {
  /** İndirilip önbelleğe yazılan tablolar. */
  updated: string[];
  /** Sunucuda artık olmadığı için önbellekten silinen tablolar. */
  removed: string[];
}

export interface ReferenceContentServiceDeps {
  client: ReferenceContentClient;
  cache: ReferenceCacheRepository;
  clock: Clock;
}

export function createReferenceContentService({
  client,
  cache,
  clock,
}: ReferenceContentServiceDeps) {
  let running: Promise<ReferenceRefreshResult> | null = null;

  const refreshOnce = async (): Promise<ReferenceRefreshResult> => {
    const manifest = await client.getManifest();
    const local = cache.getVersions();
    const result: ReferenceRefreshResult = { updated: [], removed: [] };

    for (const entry of manifest) {
      if (local[entry.name] === entry.version) continue;
      const content = await client.getTable(entry.name);
      // Manifest ile indirme arasında tablo kaldırıldıysa bir sonraki kontrolde temizlenir.
      if (!content) continue;
      cache.save(entry.name, content.version, content.items, clock.now().toISOString());
      result.updated.push(entry.name);
    }

    const remote = new Set(manifest.map((entry) => entry.name));
    result.removed = Object.keys(local).filter((name) => !remote.has(name));
    cache.remove(result.removed);
    return result;
  };

  return {
    /**
     * Sürüm kontrolü ve gerekiyorsa indirme. Aynı anda tek kontrol çalışır; ikinci çağrı
     * süren kontrolün sonucunu bekler. Bağlantı hatası yukarı iletilir, önbellek bozulmaz:
     * bir tablo indirilemezse önceki indirilenler kayıtlı kalır.
     */
    refresh(): Promise<ReferenceRefreshResult> {
      running ??= refreshOnce().finally(() => {
        running = null;
      });
      return running;
    },

    /** Tablonun önbellekteki öğeleri (sıralı); hiç indirilmediyse boş liste. */
    getItems(tableName: string): CachedReferenceItem[] {
      return cache.getItems(tableName);
    },

    /** Tablonun canlı sorgusu (`useLiveQuery`); sonucu `toItems` ile öğelere çevrilir. */
    watch: (tableName: string) => cache.watch(tableName),

    toItems(rows: readonly { items: string }[]): CachedReferenceItem[] {
      return rows[0] ? cache.parseItems(rows[0].items) : [];
    },
  };
}

export type ReferenceContentService = ReturnType<typeof createReferenceContentService>;
