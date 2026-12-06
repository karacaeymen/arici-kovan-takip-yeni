import type { ReferenceRepository } from '../repositories/reference.repository.ts';
import { createUserReferenceRepository } from '../repositories/reference.repository.ts';

/** Referans içerikteki tek öğe; `data`'nın alanları tabloya göre değişir (domain şemaları, T4.2). */
export interface ReferenceItem {
  code: string;
  sortOrder: number;
  data: Record<string, unknown>;
}

export interface ReferenceTableContent {
  table: string;
  version: number;
  items: ReferenceItem[];
}

export interface ReferenceContentService {
  /** Tablonun sürümü ve bütün içeriği; tablo yoksa `null`. */
  getTable(name: string): Promise<ReferenceTableContent | null>;
}

export function createReferenceContentService(deps: {
  repository: ReferenceRepository;
}): ReferenceContentService {
  return {
    async getTable(name) {
      const content = await deps.repository.getTable(name);
      if (!content) return null;
      return {
        table: name,
        version: content.version,
        items: content.items.map((item) => ({
          code: item.code,
          sortOrder: item.sort_order,
          data: item.data,
        })),
      };
    },
  };
}

/** Kullanıcının oturumuyla çalışan servis (route bunu kullanır). */
export function createDefaultReferenceContentService(
  authorization: string,
): ReferenceContentService {
  return createReferenceContentService({
    repository: createUserReferenceRepository(authorization),
  });
}
