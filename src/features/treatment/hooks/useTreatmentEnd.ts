import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo, useState } from 'react';

import type { Treatment } from '../../../domain/entities/treatment';
import { getTreatmentService, type TreatmentEndErrors, type TreatmentEndValues } from '../services';

// Süren ilaçlamaya bitiş günü girme (TODO.md T3.3): Screen → hook → TreatmentService.watch*() →
// Repository. Bitiş bugünle başlar; doğrulama, arınma önizlemesi ve kayıt `TreatmentService`'te.

export function useTreatmentEnd(treatmentId: string) {
  const service = getTreatmentService();
  const treatmentQuery = useMemo(() => service.watchTreatment(treatmentId), [service, treatmentId]);
  const treatmentRows = useLiveQuery(treatmentQuery, [treatmentId]);
  const productQuery = useMemo(() => service.watchProducts(), [service]);
  const productRows = useLiveQuery(productQuery);

  const treatment = (treatmentRows.data[0] as Treatment | undefined) ?? null;
  const products = useMemo(() => service.toProducts(productRows.data), [service, productRows.data]);

  const [values, setValues] = useState<TreatmentEndValues>(() => service.emptyEndForm());
  const [errors, setErrors] = useState<TreatmentEndErrors>({});
  const [failed, setFailed] = useState(false);
  // Kaydedince canlı sorgu kaydı "bitmiş" gösterir; ekran geri dönerken o hâli göstermesin.
  const [saved, setSaved] = useState(false);

  const setEndedOn = (endedOn: string) => {
    setValues({ endedOn });
    setErrors({});
    setFailed(false);
  };

  /** Kaydeder; başarılıysa `true` (hatalar `errors`'ta, beklenmedik hata `failed`'da). */
  const submit = (): boolean => {
    try {
      const result = service.end(treatmentId, values);
      if (!result.ok) setErrors(result.errors);
      else setSaved(true);
      return result.ok;
    } catch {
      setFailed(true);
      return false;
    }
  };

  return {
    loaded: treatmentRows.updatedAt !== undefined,
    treatment,
    /** Listedeki ürünün adı ya da elle yazılan ad. */
    productName: treatment ? service.productNameOf(products, treatment.productCode) : '',
    /** Bitiş günü zaten girilmiş (başka telefondan ya da eski bir bağlantıdan açıldı). */
    alreadyEnded: treatment !== null && treatment.endedOn !== null && !saved,
    values,
    errors,
    failed,
    preview: treatment ? service.endPreview(treatment, values) : null,
    setEndedOn,
    submit,
  };
}

export type TreatmentEndView = ReturnType<typeof useTreatmentEnd>;
