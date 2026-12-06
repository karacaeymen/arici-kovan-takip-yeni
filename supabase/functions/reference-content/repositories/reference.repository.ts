import { createUserClient, type DbClient } from '../../_shared/db/client.ts';

/** `reference_tables` satırı. */
export interface ReferenceTableRow {
  name: string;
  version: number;
  updated_at: string;
}

/** `reference_table_content` içindeki tek öğe. */
export interface ReferenceItemRow {
  code: string;
  sort_order: number;
  data: Record<string, unknown>;
}

export interface ReferenceRepository {
  /** Bütün referans tabloları ve sürümleri, ada göre. */
  listTables(): Promise<ReferenceTableRow[]>;
  /** Tablonun sürümü ve içeriği tek okumada; tablo yoksa `null`. */
  getTable(name: string): Promise<{ version: number; items: ReferenceItemRow[] } | null>;
}

/** SQL çağrıları yalnızca buradadır. İstemci kullanıcının JWT'siyle çalışır, RLS geçerlidir. */
export function createReferenceRepository(client: DbClient): ReferenceRepository {
  return {
    async listTables() {
      const { data, error } = await client
        .from('reference_tables')
        .select('name, version, updated_at')
        .order('name');
      if (error) throw new Error(`reference_tables okunamadı: ${error.message}`);
      return (data ?? []) as ReferenceTableRow[];
    },
    async getTable(name) {
      const { data, error } = await client.rpc('reference_table_content', { p_name: name });
      if (error) throw new Error(`reference_table_content başarısız: ${error.message}`);
      const row = ((data ?? []) as { version: number; items: ReferenceItemRow[] }[])[0];
      return row ? { version: row.version, items: row.items } : null;
    },
  };
}

/** Kullanıcının `Authorization` başlığıyla çalışan repository. */
export function createUserReferenceRepository(authorization: string): ReferenceRepository {
  return createReferenceRepository(createUserClient(authorization));
}
