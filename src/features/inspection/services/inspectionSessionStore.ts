import { z } from 'zod';

import { idSchema } from '../../../domain/shared/ids';

// Toplu denetim oturumunun telefonda saklandığı yer (TODO.md T3.2). Oturum yalnızca bu cihaza
// aittir, sunucuya gitmez; uygulama kapanıp açılınca kaldığı kovandan sürer. Denetim kayıtlarının
// kendisi her zamanki gibi veritabanına ve outbox'a yazılır.

const STORAGE_KEY = 'inspection-session/v1';

const hiveResultSchema = z.discriminatedUnion('status', [
  z.object({ status: z.literal('inspected'), inspectionId: idSchema }),
  z.object({ status: z.literal('skipped') }),
]);

export const inspectionSessionSchema = z.object({
  id: idSchema,
  businessId: idSchema,
  apiaryId: idSchema,
  /** Gezilecek kovanlar, numara sırasıyla. */
  hiveIds: z.array(idSchema).min(1),
  currentHiveId: idSchema,
  results: z.record(idSchema, hiveResultSchema),
  startedAt: z.string(),
  /** Özet ekranına geçildi; kovan kaydı artık eklenmez. */
  finishedAt: z.string().nullable(),
});

export type InspectionSession = z.infer<typeof inspectionSessionSchema>;
export type SessionHiveResult = z.infer<typeof hiveResultSchema>;

/** Anahtar-değer saklama (gerçekte `expo-sqlite/kv-store`, testte bellek). */
export interface SessionStorage {
  getItemSync(key: string): string | null;
  setItemSync(key: string, value: string): void;
  removeItemSync(key: string): unknown;
}

export function createInspectionSessionStore(storage: SessionStorage) {
  const listeners = new Set<() => void>();
  let cached: InspectionSession | null | undefined;

  const read = (): InspectionSession | null => {
    const raw = storage.getItemSync(STORAGE_KEY);
    if (raw === null) return null;
    try {
      const parsed = inspectionSessionSchema.safeParse(JSON.parse(raw));
      return parsed.success ? parsed.data : null;
    } catch {
      return null;
    }
  };

  const notify = () => listeners.forEach((listener) => listener());

  return {
    /** Kayıtlı oturum; yoksa ya da okunamıyorsa `null`. Aynı nesne döner (useSyncExternalStore). */
    get(): InspectionSession | null {
      if (cached === undefined) cached = read();
      return cached;
    },
    save(session: InspectionSession): void {
      storage.setItemSync(STORAGE_KEY, JSON.stringify(session));
      cached = session;
      notify();
    },
    clear(): void {
      storage.removeItemSync(STORAGE_KEY);
      cached = null;
      notify();
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export type InspectionSessionStore = ReturnType<typeof createInspectionSessionStore>;

/** Testler için bellekte saklama. */
export function createMemorySessionStorage(): SessionStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItemSync: (key) => data.get(key) ?? null,
    setItemSync: (key, value) => void data.set(key, value),
    removeItemSync: (key) => data.delete(key),
  };
}
