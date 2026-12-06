import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';

import { getReferenceContentService } from '../../../services/reference';

// İklim profili seçenekleri (TODO.md T2.2): referans içerikten (T4.1) canlı okunur. İçerik
// T4.2'de gelir; o zamana kadar liste boştur ve seçici bunu söyler. Öğenin görünen adı
// `data.name`'dir; yoksa kod gösterilir (alanları T4.2'deki domain şeması belirler).

export const CLIMATE_PROFILES_TABLE = 'climate_profiles';

export interface ClimateProfileOption {
  code: string;
  label: string;
}

export function useClimateProfiles(): ClimateProfileOption[] {
  const service = getReferenceContentService();
  const query = useMemo(() => service.watch(CLIMATE_PROFILES_TABLE), [service]);
  const result = useLiveQuery(query);
  return useMemo(
    () =>
      service.toItems(result.data).map((item) => ({
        code: item.code,
        label: typeof item.data.name === 'string' ? item.data.name : item.code,
      })),
    [service, result.data],
  );
}
