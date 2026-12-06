import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo, useState, useSyncExternalStore } from 'react';

import type { Apiary } from '../../../domain/entities/apiary';
import type { Hive } from '../../../domain/entities/hive';
import { getAuthService } from '../../../services/auth';
import {
  countHivesByStatus,
  DEFAULT_HIVE_FILTER,
  filterHives,
  getHiveService,
  type HiveStatusFilter,
} from '../services';

// Kovan listesi (TODO.md T2.4): Screen → hook → HiveService.watch*() → Repository. Kayıtlar
// canlıdır; arama ve durum filtresi saf domain fonksiyonuyla (`filterHives`) uygulanır.

export interface HiveListItem {
  hive: Hive;
  /** Kovanın arılığı; liste tek arılığa ait değilse kartta gösterilir. */
  apiaryName: string | null;
}

/** `apiaryId` verilirse yalnızca o arılığın kovanları; yoksa işletmenin tüm kovanları. */
export function useHiveList(apiaryId: string | null) {
  const service = getHiveService();
  const auth = getAuthService();
  const { user } = useSyncExternalStore(auth.subscribe, auth.getSnapshot);
  const ownerId = user?.id ?? '';
  const businessQuery = useMemo(() => service.watchBusinesses(ownerId), [service, ownerId]);
  const businesses = useLiveQuery(businessQuery, [ownerId]);
  const businessId = businesses.data[0]?.id ?? '';

  const hiveQuery = useMemo(() => service.watchHives(businessId), [service, businessId]);
  const hives = useLiveQuery(hiveQuery, [businessId]);
  const apiaryQuery = useMemo(() => service.watchApiaries(businessId), [service, businessId]);
  const apiaries = useLiveQuery(apiaryQuery, [businessId]);

  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<HiveStatusFilter>(DEFAULT_HIVE_FILTER.status);

  const apiaryNames = useMemo(
    () => new Map((apiaries.data as Apiary[]).map((apiary) => [apiary.id, apiary.name])),
    [apiaries.data],
  );
  const scoped = useMemo(
    () => filterHives(hives.data as Hive[], { query: '', status: 'all', apiaryId }),
    [hives.data, apiaryId],
  );
  const items = useMemo<HiveListItem[]>(
    () =>
      filterHives(scoped, { query, status, apiaryId: null }).map((hive) => ({
        hive,
        apiaryName: apiaryId === null ? (apiaryNames.get(hive.apiaryId) ?? null) : null,
      })),
    [scoped, query, status, apiaryId, apiaryNames],
  );

  return {
    loaded:
      businesses.updatedAt !== undefined &&
      hives.updatedAt !== undefined &&
      apiaries.updatedAt !== undefined,
    items,
    /** Arılıktaki (ya da işletmedeki) kovan sayısı, filtreden önce. */
    total: scoped.length,
    statusCounts: useMemo(() => countHivesByStatus(scoped), [scoped]),
    /** Liste tek arılığa aitse o arılığın adı (başlık için). */
    apiaryName: apiaryId === null ? null : (apiaryNames.get(apiaryId) ?? null),
    query,
    status,
    setQuery,
    setStatus,
  };
}

export type HiveListView = ReturnType<typeof useHiveList>;
