import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';

import type { Apiary } from '../../../domain/entities/apiary';
import { getHiveService } from '../services';

// Kovanların ekleneceği arılık (TODO.md T2.3). Canlıdır: arılık silinirse ekran bunu görür.

export function useHiveApiary(apiaryId: string) {
  const service = getHiveService();
  const query = useMemo(() => service.watchApiary(apiaryId), [service, apiaryId]);
  const result = useLiveQuery(query, [apiaryId]);
  return {
    loaded: result.updatedAt !== undefined,
    apiary: (result.data[0] as Apiary | undefined) ?? null,
  };
}
