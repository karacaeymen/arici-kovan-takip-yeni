import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo, useState, useSyncExternalStore } from 'react';

import type { Hive } from '../../../domain/entities/hive';
import { getAuthService } from '../../../services/auth';
import {
  getHarvestService,
  type HarvestConflict,
  type HarvestFormErrors,
  type HarvestFormValues,
} from '../services';
import { useNoteDictation } from './useNoteDictation';

// Bal sağımı formu (TODO.md T3.5): Screen → hook → HarvestService.watch*() → Repository.
// Sağılan kovanlar kimlikleriyle gelir (tek ya da toplu). Arınma süresi çakışırsa kayıt
// bekletilir, çakışmalar `conflicts`'te durur; kullanıcı onaylarsa `confirm` kaydeder.

export function useHarvestForm(hiveIds: readonly string[]) {
  const service = getHarvestService();
  const auth = getAuthService();
  const { user } = useSyncExternalStore(auth.subscribe, auth.getSnapshot);
  const ownerId = user?.id ?? '';
  const businessQuery = useMemo(() => service.watchBusinesses(ownerId), [service, ownerId]);
  const businesses = useLiveQuery(businessQuery, [ownerId]);
  const businessId = businesses.data[0]?.id ?? '';
  const hiveQuery = useMemo(() => service.watchHives(businessId), [service, businessId]);
  const hiveRows = useLiveQuery(hiveQuery, [businessId]);

  const wanted = useMemo(() => new Set(hiveIds), [hiveIds]);
  const hives = useMemo(
    () => (hiveRows.data as Hive[]).filter((hive) => wanted.has(hive.id)),
    [hiveRows.data, wanted],
  );

  const [values, setValues] = useState<HarvestFormValues>(() => service.emptyForm());
  const [errors, setErrors] = useState<HarvestFormErrors>({});
  const [failed, setFailed] = useState(false);
  const [conflicts, setConflicts] = useState<HarvestConflict[] | null>(null);

  const change = (patch: Partial<HarvestFormValues>) => {
    setValues((current) => ({ ...current, ...patch }));
    setErrors((current) => {
      const next: HarvestFormErrors = { ...current };
      if ('frameCount' in patch || 'weightKg' in patch) delete next.amount;
      for (const key of Object.keys(patch)) delete next[key as keyof HarvestFormErrors];
      return next;
    });
    setFailed(false);
  };

  const save = (acknowledged: boolean): boolean => {
    try {
      const result = service.create(hives, values, { acknowledged });
      if (result.status === 'invalid') setErrors(result.errors);
      if (result.status === 'conflict') setConflicts(result.conflicts);
      else setConflicts(null);
      return result.status === 'saved';
    } catch {
      setConflicts(null);
      setFailed(true);
      return false;
    }
  };

  const setNotes = (notes: string) => change({ notes });
  const dictation = useNoteDictation(values.notes, setNotes);

  return {
    loaded: businesses.updatedAt !== undefined && hiveRows.updatedAt !== undefined,
    /** Sağılan kovanların numaraları, küçükten büyüğe. */
    numbers: hives.map((hive) => hive.number),
    values,
    errors,
    failed,
    /** Arınma süresi dolmamış ilaçlamalar; uyarı kapalıysa `null`. */
    conflicts,
    setHarvestedOn: (harvestedOn: string) => change({ harvestedOn }),
    setFrameCount: (frameCount: string) => change({ frameCount }),
    setWeightKg: (weightKg: string) => change({ weightKg }),
    setNotes,
    dictation,
    /** Kaydeder; başarılıysa `true`. Çakışma varsa kaydetmez, uyarıyı açar. */
    submit: () => save(false),
    /** Uyarıya rağmen kaydeder ("Yine de kaydet"). */
    confirm: () => save(true),
    /** Uyarıyı kapatır; kayıt yapılmaz. */
    dismissConflicts: () => setConflicts(null),
  };
}

export type HarvestFormView = ReturnType<typeof useHarvestForm>;
