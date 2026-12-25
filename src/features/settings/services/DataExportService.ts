import type { ApiaryRepository } from '../../../data/repositories/ApiaryRepository';
import type { BusinessRepository } from '../../../data/repositories/BusinessRepository';
import { compareCalendarDates, parseDisplayDate } from '../../../domain/shared/timestamps';
import { withServiceErrors } from '../../../lib/observability/withServiceErrors';
import type {
  CsvDataset,
  CsvExportFilter,
  CsvExportService,
  CsvExportTexts,
} from '../../../services/export';

// Ayarlar → Verileri dışa aktar ekranının servisi (TODO.md T6.6): Screen → hook → bu servis →
// Repository / CsvExportService. Ekrandaki süzgeç (GG.AA.YYYY yazılmış tarihler) burada
// `CsvExportFilter`'a çevrilip doğrulanır; CSV üretimi ve paylaşım `CsvExportService`'tedir.

export interface DataExportFormValues {
  dataset: CsvDataset;
  /** `null`: tüm arılıklar. */
  apiaryId: string | null;
  /** GG.AA.YYYY; boşsa alt sınır yok. */
  from: string;
  /** GG.AA.YYYY; boşsa üst sınır yok. */
  to: string;
}

export interface DataExportFormErrors {
  from?: 'invalid';
  to?: 'invalid' | 'before_start';
}

export type DataExportResult =
  | { ok: true; fileName: string; rowCount: number }
  | { ok: false; reason: 'empty' }
  | { ok: false; reason: 'invalid'; errors: DataExportFormErrors };

export const EMPTY_DATA_EXPORT_FORM: DataExportFormValues = {
  dataset: 'inspections',
  apiaryId: null,
  from: '',
  to: '',
};

export interface DataExportServiceDeps {
  businesses: Pick<BusinessRepository, 'watchByOwner'>;
  apiaries: Pick<ApiaryRepository, 'watchByBusiness'>;
  csv: Pick<CsvExportService, 'countRows' | 'exportCsv'>;
}

const hasErrors = (errors: DataExportFormErrors) =>
  errors.from !== undefined || errors.to !== undefined;

/** Yazılan tarihleri süzgece çevirir; boş tarih sınır koymaz. */
function readFilter(values: DataExportFormValues): {
  filter: CsvExportFilter;
  errors: DataExportFormErrors;
} {
  const errors: DataExportFormErrors = {};
  const fromText = values.from.trim();
  const toText = values.to.trim();
  const from = fromText === '' ? null : parseDisplayDate(fromText);
  const to = toText === '' ? null : parseDisplayDate(toText);
  if (fromText !== '' && from === null) errors.from = 'invalid';
  if (toText !== '' && to === null) errors.to = 'invalid';
  if (from !== null && to !== null && compareCalendarDates(from, to) > 0) {
    errors.to = 'before_start';
  }
  return { filter: { apiaryId: values.apiaryId, from, to }, errors };
}

export function createDataExportService(deps: DataExportServiceDeps) {
  // Canlı sorgular sarılmaz (bkz. ApiaryService): `useLiveQuery` sorgu bilgisine ihtiyaç duyar.
  const queries = {
    /** Kullanıcının işletmesi. */
    watchBusinesses: (ownerId: string) => deps.businesses.watchByOwner(ownerId),
    /** İşletmenin arılıkları, ada göre: süzgeçteki seçenekler. */
    watchApiaries: (businessId: string) => deps.apiaries.watchByBusiness(businessId),
  };

  const commands = withServiceErrors(
    {
      /** Süzgecin tarih hataları (yazılamayan tarih, ters aralık). */
      validate(values: DataExportFormValues): DataExportFormErrors {
        return readFilter(values).errors;
      },

      /** Süzgece uyan satır sayıları, veri kümesi başına; tarihlerde hata varsa `null`. */
      countRows(
        businessId: string,
        values: DataExportFormValues,
      ): Record<CsvDataset, number> | null {
        const { filter, errors } = readFilter(values);
        if (hasErrors(errors)) return null;
        return deps.csv.countRows(businessId, filter);
      },

      /** CSV'yi yazar ve paylaşım penceresini açar; tarih hatası ya da boş sonuç hata değildir. */
      async exportCsv(
        businessId: string,
        values: DataExportFormValues,
        texts: CsvExportTexts,
      ): Promise<DataExportResult> {
        const { filter, errors } = readFilter(values);
        if (hasErrors(errors)) return { ok: false, reason: 'invalid', errors };
        const result = await deps.csv.exportCsv(businessId, values.dataset, filter, texts);
        if (result.ok) return { ok: true, fileName: result.fileName, rowCount: result.rowCount };
        if (result.reason === 'empty') return { ok: false, reason: 'empty' };
        return { ok: false, reason: 'invalid', errors: { to: 'before_start' } };
      },
    },
    { feature: 'export' },
  );

  return { ...queries, ...commands };
}

export type DataExportService = ReturnType<typeof createDataExportService>;
