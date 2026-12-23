import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo, useState, useSyncExternalStore } from 'react';

import type { Apiary } from '../../../domain/entities/apiary';
import type { Hive } from '../../../domain/entities/hive';
import { getAuthService } from '../../../services/auth';
import { getHiveRelocationService, type RelocationErrors } from '../services';

// Kovan taşıma (TODO.md T2.6): Screen → hook → HiveRelocationService.watch*() → Repository.
// Taşınacak kovanlar kimlikleriyle gelir; tek kovan da toplu seçim de aynı yoldan geçer.

export interface RelocationTarget {
  id: string;
  name: string;
  /** Seçilen kovanların hepsi zaten bu arılıkta. */
  current: boolean;
}

export function useRelocation(hiveIds: readonly string[]) {
  const service = getHiveRelocationService();
  const auth = getAuthService();
  const { user } = useSyncExternalStore(auth.subscribe, auth.getSnapshot);
  const ownerId = user?.id ?? '';
  const businessQuery = useMemo(() => service.watchBusinesses(ownerId), [service, ownerId]);
  const businesses = useLiveQuery(businessQuery, [ownerId]);
  const businessId = businesses.data[0]?.id ?? '';
  const hiveQuery = useMemo(() => service.watchHives(businessId), [service, businessId]);
  const hiveRows = useLiveQuery(hiveQuery, [businessId]);
  const apiaryQuery = useMemo(() => service.watchApiaries(businessId), [service, businessId]);
  const apiaryRows = useLiveQuery(apiaryQuery, [businessId]);

  const [target, setTargetState] = useState<string | null>(null);
  const [notes, setNotesState] = useState('');
  const [errors, setErrors] = useState<RelocationErrors>({});
  const [failed, setFailed] = useState(false);

  const wanted = useMemo(() => new Set(hiveIds), [hiveIds]);
  const hives = useMemo(
    () => (hiveRows.data as Hive[]).filter((hive) => wanted.has(hive.id)),
    [hiveRows.data, wanted],
  );
  const apiaries = apiaryRows.data as Apiary[];
  const names = useMemo(() => new Map(apiaries.map((a) => [a.id, a.name])), [apiaries]);
  const fromIds = useMemo(() => [...new Set(hives.map((hive) => hive.apiaryId))], [hives]);
  const targets = useMemo<RelocationTarget[]>(
    () =>
      apiaries.map((apiary) => ({
        id: apiary.id,
        name: apiary.name,
        current: fromIds.length === 1 && fromIds[0] === apiary.id,
      })),
    [apiaries, fromIds],
  );

  const setTarget = (id: string) => {
    setTargetState(id);
    setErrors((current) => ({ ...current, target: undefined }));
    setFailed(false);
  };
  const setNotes = (value: string) => {
    setNotesState(value);
    setErrors((current) => ({ ...current, notes: undefined }));
    setFailed(false);
  };

  /** Taşır; başarılıysa `true` (hatalar `errors`'ta, beklenmedik hata `failed`'da). */
  const submit = (): boolean => {
    try {
      const result = service.relocate(hives, target, notes);
      if (!result.ok) setErrors(result.errors);
      return result.ok;
    } catch {
      setFailed(true);
      return false;
    }
  };

  return {
    loaded:
      businesses.updatedAt !== undefined &&
      hiveRows.updatedAt !== undefined &&
      apiaryRows.updatedAt !== undefined,
    /** Taşınacak kovanların numaraları, küçükten büyüğe. */
    numbers: hives.map((hive) => hive.number),
    /** Kovanların şu anki arılıklarının adları. */
    fromNames: fromIds.map((id) => names.get(id) ?? ''),
    targets,
    target,
    notes,
    errors,
    failed,
    setTarget,
    setNotes,
    submit,
  };
}

export type RelocationView = ReturnType<typeof useRelocation>;
