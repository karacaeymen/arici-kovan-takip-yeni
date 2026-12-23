import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo, useState, useSyncExternalStore } from 'react';

import type { Hive } from '../../../domain/entities/hive';
import { getAuthService } from '../../../services/auth';
import {
  getTreatmentService,
  type TreatmentFormErrors,
  type TreatmentFormValues,
  type TreatmentProduct,
} from '../services';
import { useNoteDictation } from './useNoteDictation';

// İlaçlama formu (TODO.md T3.3): Screen → hook → TreatmentService.watch*() → Repository. Kovanlar
// kimlikleriyle gelir (tek kovan da toplu seçim de aynı yoldan); doğrulama, arınma önizlemesi ve
// kayıt `TreatmentService`'te. Form elemanları (`TreatmentProductPicker`, `TreatmentForm`) props alır.

export function useTreatmentForm(hiveIds: readonly string[]) {
  const service = getTreatmentService();
  const auth = getAuthService();
  const { user } = useSyncExternalStore(auth.subscribe, auth.getSnapshot);
  const ownerId = user?.id ?? '';
  const businessQuery = useMemo(() => service.watchBusinesses(ownerId), [service, ownerId]);
  const businesses = useLiveQuery(businessQuery, [ownerId]);
  const businessId = businesses.data[0]?.id ?? '';
  const hiveQuery = useMemo(() => service.watchHives(businessId), [service, businessId]);
  const hiveRows = useLiveQuery(hiveQuery, [businessId]);
  const productQuery = useMemo(() => service.watchProducts(), [service]);
  const productRows = useLiveQuery(productQuery);

  const wanted = useMemo(() => new Set(hiveIds), [hiveIds]);
  const hives = useMemo(
    () => (hiveRows.data as Hive[]).filter((hive) => wanted.has(hive.id)),
    [hiveRows.data, wanted],
  );
  const products = useMemo(() => service.toProducts(productRows.data), [service, productRows.data]);

  const [values, setValues] = useState<TreatmentFormValues>(() => service.emptyForm());
  const [errors, setErrors] = useState<TreatmentFormErrors>({});
  const [failed, setFailed] = useState(false);

  const change = (patch: Partial<TreatmentFormValues>) => {
    setValues((current) => ({ ...current, ...patch }));
    setErrors((current) => {
      const next: TreatmentFormErrors = { ...current };
      delete next.form;
      for (const key of Object.keys(patch)) delete next[key as keyof TreatmentFormErrors];
      return next;
    });
    setFailed(false);
  };

  /** Listeden ürün seçilir; arınma süresi biliniyorsa üründen kopyalanır. */
  const selectProduct = (product: TreatmentProduct) =>
    change({
      productCode: product.code,
      productName: product.name,
      withdrawalDays:
        product.withdrawalDays === null ? values.withdrawalDays : String(product.withdrawalDays),
    });
  /** Ürün adı elle yazılır (listede yok ya da liste henüz inmedi). */
  const setProductText = (productCode: string) => change({ productCode, productName: null });

  /** Kaydeder; başarılıysa `true` (hatalar `errors`'ta, beklenmedik hata `failed`'da). */
  const submit = (): boolean => {
    try {
      const result = service.create(hives, values);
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
    /** İlaçlanacak kovanların numaraları, küçükten büyüğe. */
    numbers: hives.map((hive) => hive.number),
    products,
    values,
    errors,
    failed,
    preview: service.withdrawalPreview(values),
    change,
    selectProduct,
    setProductText,
    setNotes,
    dictation,
    submit,
  };
}

export type TreatmentFormView = ReturnType<typeof useTreatmentForm>;
