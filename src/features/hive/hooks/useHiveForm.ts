import { useState } from 'react';

import type { Apiary } from '../../../domain/entities/apiary';
import type { Hive } from '../../../domain/entities/hive';
import {
  EMPTY_HIVE_FORM,
  getHiveService,
  type HiveFormErrors,
  type HiveFormValues,
} from '../services';
import { useNoteDictation } from './useNoteDictation';

// Tek kovan ekleme formu (TODO.md T2.3). Doğrulama serviste; hook değerleri ve hata türlerini tutar.

export function useHiveForm(apiary: Apiary | null) {
  const service = getHiveService();
  const [values, setValues] = useState<HiveFormValues>(EMPTY_HIVE_FORM);
  const [errors, setErrors] = useState<HiveFormErrors>({});
  const [failed, setFailed] = useState(false);

  // Arılık yüklenince sıradaki numara bir kez önerilir; kullanıcı yazdıysa üstüne yazılmaz.
  const [suggestedFor, setSuggestedFor] = useState<string | null>(null);
  if (apiary && apiary.id !== suggestedFor) {
    setSuggestedFor(apiary.id);
    let suggestion: number | null = null;
    try {
      suggestion = service.suggestNumber(apiary.businessId);
    } catch {
      // Öneri yoksa alan boş kalır; kullanıcı numarayı kendisi yazar.
    }
    if (suggestion !== null) {
      const number = String(suggestion);
      setValues((current) => (current.number === '' ? { ...current, number } : current));
    }
  }

  const change = (patch: Partial<HiveFormValues>) => {
    setValues((current) => ({ ...current, ...patch }));
    setErrors((current) => {
      const next = { ...current };
      for (const key of Object.keys(patch) as (keyof HiveFormErrors)[]) delete next[key];
      return next;
    });
    setFailed(false);
  };

  /** Kaydeder; başarılıysa kovanı, değilse `null` döner (hatalar `errors`'ta). */
  const submit = (): Hive | null => {
    if (!apiary) {
      setFailed(true);
      return null;
    }
    try {
      const result = service.create(apiary, values);
      if (!result.ok) {
        setErrors(result.errors);
        return null;
      }
      return result.hive;
    } catch {
      setFailed(true);
      return null;
    }
  };

  const setNotes = (notes: string) => change({ notes });
  const dictation = useNoteDictation(values.notes, setNotes);

  return {
    values,
    errors,
    /** Kayıt beklenmedik biçimde başarısız oldu. */
    failed,
    ready: apiary !== null,
    setNumber: (number: string) => change({ number }),
    setName: (name: string) => change({ name }),
    setNotes,
    /** Not alanına sesle yazma (mikrofon düğmesi). */
    dictation,
    submit,
  };
}

export type HiveFormView = ReturnType<typeof useHiveForm>;
