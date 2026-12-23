import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo, useState } from 'react';

import type { Hive } from '../../../domain/entities/hive';
import type { Inspection, VarroaMethod } from '../../../domain/entities/inspection';
import {
  DEFAULT_VARROA_SAMPLE,
  EMPTY_INSPECTION_FORM,
  getInspectionService,
  type InspectionFormErrors,
  type InspectionFormValues,
} from '../services';
import { useNoteDictation } from './useNoteDictation';

// Hızlı denetim formu (TODO.md T3.1): form durumu ve doğrulama sonucu burada; doğrulama ve kayıt
// `InspectionService`'te. Bölümler (`FrameCounterSection` …) yalnızca props alır.

export interface InspectionFormOptions {
  /** Toplu denetimde (T3.2) kayıt bu oturumla gruplanır. */
  sessionId?: string;
  onSaved?: (inspection: Inspection) => void;
}

export function useInspectionForm(hiveId: string, options: InspectionFormOptions = {}) {
  const service = getInspectionService();
  const hiveQuery = useMemo(() => service.watchHive(hiveId), [service, hiveId]);
  const hiveResult = useLiveQuery(hiveQuery, [hiveId]);
  const hive = (hiveResult.data as Hive[])[0] ?? null;

  const [values, setValues] = useState<InspectionFormValues>(EMPTY_INSPECTION_FORM);
  const [errors, setErrors] = useState<InspectionFormErrors>({});
  const [failed, setFailed] = useState(false);

  // Toplu denetimde kovan değişince form boşalır (önceki kovanın değerleri taşınmaz).
  const [formHiveId, setFormHiveId] = useState(hiveId);
  if (formHiveId !== hiveId) {
    setFormHiveId(hiveId);
    setValues(EMPTY_INSPECTION_FORM);
    setErrors({});
    setFailed(false);
  }

  const change = (patch: Partial<InspectionFormValues>) => {
    setValues((current) => ({ ...current, ...patch }));
    setErrors((current) => {
      const next: InspectionFormErrors = { ...current };
      delete next.form;
      for (const key of Object.keys(patch)) delete next[key as keyof InspectionFormErrors];
      return next;
    });
    setFailed(false);
  };

  /** Yöntem seçilir; örnekli yöntemde örnek boşsa yaygın örnek sayısı önerilir. */
  const setVarroaMethod = (varroaMethod: VarroaMethod | null) => {
    const sampled = varroaMethod === 'alcohol_wash' || varroaMethod === 'sugar_roll';
    change({
      varroaMethod,
      varroaSampleSize:
        sampled && values.varroaSampleSize === '' ? DEFAULT_VARROA_SAMPLE : values.varroaSampleSize,
    });
  };

  /** Kaydeder; başarılıysa `true` (hatalar `errors`'ta, beklenmedik hata `failed`'da). */
  const submit = (): boolean => {
    if (!hive) {
      setFailed(true);
      return false;
    }
    try {
      const result = service.create(hive, values, { sessionId: options.sessionId });
      if (!result.ok) {
        setErrors(result.errors);
        return false;
      }
      options.onSaved?.(result.inspection);
      return true;
    } catch {
      setFailed(true);
      return false;
    }
  };

  const setNotes = (notes: string) => change({ notes });
  const dictation = useNoteDictation(values.notes, setNotes);

  return {
    loaded: hiveResult.updatedAt !== undefined,
    hive,
    values,
    errors,
    failed,
    varroa: service.varroaSummary(values),
    change,
    setVarroaMethod,
    setNotes,
    dictation,
    submit,
  };
}

export type InspectionFormView = ReturnType<typeof useInspectionForm>;
