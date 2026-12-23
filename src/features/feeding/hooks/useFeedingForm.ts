import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo, useState, useSyncExternalStore } from 'react';

import type { FeedType } from '../../../domain/entities/feeding';
import type { Hive } from '../../../domain/entities/hive';
import { getAuthService } from '../../../services/auth';
import { getFeedingService, type FeedingFormErrors, type FeedingFormValues } from '../services';
import { useNoteDictation } from './useNoteDictation';

// Besleme formu (TODO.md T3.4): Screen → hook → FeedingService.watch*() → Repository.
// Beslenecek kovanlar kimlikleriyle gelir; tek kovan da toplu seçim de aynı yoldan geçer.
// Doğrulama, toplam ve kayıt serviste; hook değerleri ve hata türlerini tutar.

export function useFeedingForm(hiveIds: readonly string[]) {
  const service = getFeedingService();
  const auth = getAuthService();
  const { user } = useSyncExternalStore(auth.subscribe, auth.getSnapshot);
  const ownerId = user?.id ?? '';
  const businessQuery = useMemo(() => service.watchBusinesses(ownerId), [service, ownerId]);
  const businesses = useLiveQuery(businessQuery, [ownerId]);
  const businessId = businesses.data[0]?.id ?? '';
  const hiveQuery = useMemo(() => service.watchHives(businessId), [service, businessId]);
  const hiveRows = useLiveQuery(hiveQuery, [businessId]);

  const [values, setValues] = useState<FeedingFormValues>(() => service.emptyForm());
  const [errors, setErrors] = useState<FeedingFormErrors>({});
  const [failed, setFailed] = useState(false);

  const wanted = useMemo(() => new Set(hiveIds), [hiveIds]);
  const hives = useMemo(
    () => (hiveRows.data as Hive[]).filter((hive) => wanted.has(hive.id)),
    [hiveRows.data, wanted],
  );

  const change = (patch: Partial<FeedingFormValues>) => {
    setValues((current) => ({ ...current, ...patch }));
    setErrors((current) => {
      const next: FeedingFormErrors = { ...current };
      delete next.form;
      for (const key of Object.keys(patch)) delete next[key as keyof FeedingFormErrors];
      return next;
    });
    setFailed(false);
  };

  /** Besin seçilir; birim o besine göre önerilir (arıcı sonra değiştirebilir). */
  const setFeedType = (feedType: FeedType) => change({ feedType, unit: service.unitFor(feedType) });

  /** Kaydeder; başarılıysa `true` (hatalar `errors`'ta, beklenmedik hata `failed`'da). */
  const submit = (): boolean => {
    try {
      const result = service.record(hives, values);
      if (!result.ok) setErrors(result.errors);
      return result.ok;
    } catch {
      setFailed(true);
      return false;
    }
  };

  const setNotes = (notes: string) => change({ notes });
  const dictation = useNoteDictation(values.notes, setNotes);

  return {
    loaded: businesses.updatedAt !== undefined && hiveRows.updatedAt !== undefined,
    /** Beslenecek kovanların numaraları, küçükten büyüğe. */
    numbers: hives.map((hive) => hive.number),
    values,
    errors,
    failed,
    /** "12 kovan × 1,5 L = 18 L"; miktar yazılmamışsa `null`. */
    total: service.total(hives.length, values),
    change,
    setFeedType,
    setNotes,
    dictation,
    submit,
  };
}

export type FeedingFormView = ReturnType<typeof useFeedingForm>;
