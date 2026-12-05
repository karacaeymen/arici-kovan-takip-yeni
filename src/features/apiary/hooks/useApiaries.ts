import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo, useSyncExternalStore } from 'react';

import type { Apiary } from '../../../domain/entities/apiary';
import { getAuthService } from '../../../services/auth';
import { getApiaryService } from '../services';

// Arılık okumaları (TODO.md T2.2): Screen → hook → ApiaryService.watch*() → Repository.
// Sonuçlar canlıdır: kayıt eklenince ya da senkronla değişince ekran kendiliğinden yenilenir.

/** Oturumdaki kullanıcının işletmesi; henüz okunmadıysa `loaded: false`. */
export function useCurrentBusiness() {
  const service = getApiaryService();
  const auth = getAuthService();
  const { user } = useSyncExternalStore(auth.subscribe, auth.getSnapshot);
  const ownerId = user?.id ?? '';
  const query = useMemo(() => service.watchBusinesses(ownerId), [service, ownerId]);
  const businesses = useLiveQuery(query, [ownerId]);
  return {
    loaded: businesses.updatedAt !== undefined,
    businessId: businesses.data[0]?.id ?? null,
  };
}

/** İşletmenin arılıkları, ada göre. */
export function useApiaries() {
  const service = getApiaryService();
  const business = useCurrentBusiness();
  const businessId = business.businessId ?? '';
  const query = useMemo(() => service.watchApiaries(businessId), [service, businessId]);
  const apiaries = useLiveQuery(query, [businessId]);
  return {
    loaded: business.loaded && apiaries.updatedAt !== undefined,
    businessId: business.businessId,
    apiaries: apiaries.data as Apiary[],
  };
}

/** Tek arılık; silinmişse ya da yoksa `apiary: null`. */
export function useApiary(id: string) {
  const service = getApiaryService();
  const query = useMemo(() => service.watchApiary(id), [service, id]);
  const result = useLiveQuery(query, [id]);
  return {
    loaded: result.updatedAt !== undefined,
    apiary: (result.data[0] as Apiary | undefined) ?? null,
  };
}

/** Arılıktaki kovan sayısı (T2.3; kovan listesi T2.4'te). */
export function useApiaryHiveCount(apiaryId: string) {
  const service = getApiaryService();
  const query = useMemo(() => service.watchHives(apiaryId), [service, apiaryId]);
  const result = useLiveQuery(query, [apiaryId]);
  return { loaded: result.updatedAt !== undefined, count: result.data.length };
}
