import { useState } from 'react';

import type { Hive } from '../../../domain/entities/hive';
import type { QueenEndReason, QueenOrigin } from '../../../domain/entities/queen';
import { getQueenService, type QueenFormErrors, type QueenFormValues } from '../services';
import { useNoteDictation } from './useNoteDictation';

// Kraliçe ekleme / değiştirme formu (TODO.md T2.5). Doğrulama serviste; hook değerleri, hata
// türlerini ve formun açık olup olmadığını tutar. Her açılışta form boş başlar (tarih bugün).

export function useQueenForm(hive: Hive | null) {
  const service = getQueenService();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<QueenFormValues>(() => service.emptyForm());
  const [errors, setErrors] = useState<QueenFormErrors>({});
  const [failed, setFailed] = useState(false);

  const change = (patch: Partial<QueenFormValues>) => {
    setValues((current) => ({ ...current, ...patch }));
    setErrors((current) => {
      const next = { ...current };
      for (const key of Object.keys(patch)) delete next[key as keyof QueenFormErrors];
      return next;
    });
    setFailed(false);
  };

  const start = () => {
    setValues(service.emptyForm());
    setErrors({});
    setFailed(false);
    setOpen(true);
  };

  /** Kaydeder; başarılıysa formu kapatıp `true` döner (hatalar `errors`'ta). */
  const submit = (): boolean => {
    if (!hive) {
      setFailed(true);
      return false;
    }
    try {
      const result = service.add(hive, values);
      if (!result.ok) {
        setErrors(result.errors);
        return false;
      }
      setOpen(false);
      return true;
    } catch {
      setFailed(true);
      return false;
    }
  };

  const setNotes = (notes: string) => change({ notes });
  const dictation = useNoteDictation(values.notes, setNotes);

  return {
    open,
    values,
    errors,
    /** Kayıt beklenmedik biçimde başarısız oldu. */
    failed,
    ready: hive !== null,
    start,
    cancel: () => setOpen(false),
    setBirthYear: (birthYear: string) => change({ birthYear }),
    setMarked: (isMarked: boolean) => change({ isMarked }),
    setOrigin: (origin: QueenOrigin) => change({ origin }),
    setIntroducedOn: (introducedOn: string) => change({ introducedOn }),
    setNotes,
    /** Not alanına sesle yazma (mikrofon düğmesi). */
    dictation,
    setPreviousEndReason: (previousEndReason: QueenEndReason) => change({ previousEndReason }),
    submit,
  };
}

export type QueenFormView = ReturnType<typeof useQueenForm>;
