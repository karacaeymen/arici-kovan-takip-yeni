import type { ReferenceRepository } from '../repositories/reference.repository.ts';
import { createUserReferenceRepository } from '../repositories/reference.repository.ts';

/** İstemcinin hangi tabloyu indirmesi gerektiğine karar verdiği liste. */
export interface ManifestEntry {
  name: string;
  version: number;
  updatedAt: string;
}

export interface ReferenceManifestService {
  getManifest(): Promise<ManifestEntry[]>;
}

export function createReferenceManifestService(deps: {
  repository: ReferenceRepository;
}): ReferenceManifestService {
  return {
    async getManifest() {
      const rows = await deps.repository.listTables();
      return rows.map((row) => ({
        name: row.name,
        version: row.version,
        updatedAt: row.updated_at,
      }));
    },
  };
}

/** Kullanıcının oturumuyla çalışan servis (route bunu kullanır). */
export function createDefaultReferenceManifestService(
  authorization: string,
): ReferenceManifestService {
  return createReferenceManifestService({
    repository: createUserReferenceRepository(authorization),
  });
}
