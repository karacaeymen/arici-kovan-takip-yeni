import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo, useRef, useState, useSyncExternalStore } from 'react';

import type { Apiary } from '../../../domain/entities/apiary';
import { getAuthService } from '../../../services/auth';
import type { CsvDataset, CsvExportTexts } from '../../../services/export';
import {
  EMPTY_DATA_EXPORT_FORM,
  getDataExportService,
  type DataExportFormErrors,
  type DataExportFormValues,
} from '../services';

// Verileri dışa aktarma (TODO.md T6.6): Screen → hook → DataExportService.watch*() (işletme,
// arılıklar) → Repository; önizleme sayıları ve CSV `DataExportService` → `CsvExportService`.
// Metinler ekrandan gelir (`csvExportTexts`), hook `i18n` bilmez.

export type DataExportStatus = 'idle' | 'exporting' | 'done' | 'empty' | 'failed';

export interface DataExportApiaryOption {
  id: string;
  name: string;
}

export function useDataExport() {
  const service = getDataExportService();
  const auth = getAuthService();
  const { user } = useSyncExternalStore(auth.subscribe, auth.getSnapshot);
  const ownerId = user?.id ?? '';
  const businessQuery = useMemo(() => service.watchBusinesses(ownerId), [service, ownerId]);
  const businesses = useLiveQuery(businessQuery, [ownerId]);
  const businessId = businesses.data[0]?.id ?? null;
  const apiaryQuery = useMemo(() => service.watchApiaries(businessId ?? ''), [service, businessId]);
  const apiaryRows = useLiveQuery(apiaryQuery, [businessId]);
  const apiaries = useMemo<DataExportApiaryOption[]>(
    () => (apiaryRows.data as Apiary[]).map(({ id, name }) => ({ id, name })),
    [apiaryRows.data],
  );

  const [form, setForm] = useState<DataExportFormValues>(EMPTY_DATA_EXPORT_FORM);
  /** Dışa aktarmaya basıldıktan sonra yazım hatası gösterilen alanlar (yazarken uyarmamak için). */
  const [checked, setChecked] = useState({ from: false, to: false });
  const [status, setStatus] = useState<DataExportStatus>('idle');
  const [result, setResult] = useState<{ fileName: string; rowCount: number } | null>(null);
  const busy = useRef(false);

  // Seçilen arılık başka telefondan silinmişse süzgeç "tüm arılıklar"a döner.
  const apiaryId = apiaries.some((a) => a.id === form.apiaryId) ? form.apiaryId : null;
  const values = useMemo(() => ({ ...form, apiaryId }), [form, apiaryId]);

  const live = service.validate(values);
  const errors: DataExportFormErrors = {};
  if (live.from && checked.from) errors.from = live.from;
  // Ters aralık yazım sürerken değil, iki tarih de tamken çıkar; hemen gösterilir.
  if (live.to && (checked.to || live.to === 'before_start')) errors.to = live.to;

  // Veri kümesi seçimi sayıları değiştirmez; yalnızca süzgeç değişince yeniden sayılır.
  const { from, to } = form;
  const counts = useMemo(() => {
    if (businessId === null) return null;
    try {
      return service.countRows(businessId, { ...EMPTY_DATA_EXPORT_FORM, apiaryId, from, to });
    } catch {
      return null;
    }
  }, [service, businessId, apiaryId, from, to]);

  const change = (patch: Partial<DataExportFormValues>) => {
    if (busy.current) return;
    setForm((current) => ({ ...current, ...patch }));
    setChecked((current) => ({
      from: 'from' in patch ? false : current.from,
      to: 'to' in patch ? false : current.to,
    }));
    setStatus('idle');
    setResult(null);
  };

  /** CSV'yi yazar ve paylaşım penceresini açar; sonuç `status`'tadır. */
  const exportCsv = async (texts: CsvExportTexts): Promise<void> => {
    if (busy.current || businessId === null) return;
    busy.current = true;
    setStatus('exporting');
    setResult(null);
    try {
      const outcome = await service.exportCsv(businessId, values, texts);
      if (outcome.ok) {
        setResult({ fileName: outcome.fileName, rowCount: outcome.rowCount });
        setStatus('done');
      } else if (outcome.reason === 'empty') {
        setStatus('empty');
      } else {
        setChecked({ from: true, to: true });
        setStatus('idle');
      }
    } catch {
      setStatus('failed');
    } finally {
      busy.current = false;
    }
  };

  const selected: CsvDataset = values.dataset;
  return {
    loaded: businesses.updatedAt !== undefined && apiaryRows.updatedAt !== undefined,
    apiaries,
    values,
    errors,
    /** Süzgece uyan satır sayıları, veri kümesi başına; tarih hatalıysa `null`. */
    counts,
    /** Seçili veri kümesinin satır sayısı; bilinmiyorsa `null`. */
    selectedCount: counts ? counts[selected] : null,
    status,
    /** Son başarılı dışa aktarma (süzgeç değişince silinir). */
    result,
    change,
    exportCsv,
  };
}

export type DataExportView = ReturnType<typeof useDataExport>;
