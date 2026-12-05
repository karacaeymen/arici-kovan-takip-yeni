import { useState } from 'react';

import type { Apiary } from '../../../domain/entities/apiary';
import type { Hive } from '../../../domain/entities/hive';
import { BULK_HIVE_MAX, planHiveRange } from '../../../domain/hive/hive-numbering';
import { getHiveService, type HiveRangeErrors, type HiveRangeValues } from '../services';

// Toplu kovan ekleme (TODO.md T2.3): "şu numaradan şu numaraya". Numaralandırma saf domain
// fonksiyonundadır; kayıt serviste tek transaction'da yapılır.

export function useBulkHiveCreate(apiary: Apiary | null) {
  const service = getHiveService();
  const [values, setValues] = useState<HiveRangeValues>({ from: '', to: '' });
  const [errors, setErrors] = useState<HiveRangeErrors>({});
  const [failed, setFailed] = useState(false);

  // Başlangıç numarası bir kez önerilir; kullanıcı yazdıysa üstüne yazılmaz.
  const [suggestedFor, setSuggestedFor] = useState<string | null>(null);
  if (apiary && apiary.id !== suggestedFor) {
    setSuggestedFor(apiary.id);
    let suggestion: number | null = null;
    try {
      suggestion = service.suggestNumber(apiary.businessId);
    } catch {
      // Öneri yoksa alan boş kalır.
    }
    if (suggestion !== null) {
      const from = String(suggestion);
      setValues((current) => (current.from === '' ? { ...current, from } : current));
    }
  }

  const change = (patch: Partial<HiveRangeValues>) => {
    setValues((current) => ({ ...current, ...patch }));
    setErrors({});
    setFailed(false);
  };

  // Önizleme: yazılan aralıkta kaç kovan eklenecek (kullanılan numaralar kayıtta denetlenir).
  const plan = planHiveRange(values.from, values.to);
  const count = plan.ok ? plan.numbers.length : null;

  /** Kaydeder; başarılıysa eklenen kovanları, değilse `null` döner. */
  const submit = (): Hive[] | null => {
    if (!apiary) {
      setFailed(true);
      return null;
    }
    try {
      const result = service.createRange(apiary, values);
      if (!result.ok) {
        setErrors(result.errors);
        return null;
      }
      return result.hives;
    } catch {
      setFailed(true);
      return null;
    }
  };

  return {
    values,
    errors,
    failed,
    ready: apiary !== null,
    /** Aralık geçerliyse eklenecek kovan sayısı. */
    count,
    /** Tek seferde eklenebilecek en fazla kovan. */
    max: BULK_HIVE_MAX,
    setFrom: (from: string) => change({ from }),
    setTo: (to: string) => change({ to }),
    submit,
  };
}

export type BulkHiveCreateView = ReturnType<typeof useBulkHiveCreate>;
