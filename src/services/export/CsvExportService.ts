import type { Apiary } from '../../domain/entities/apiary';
import type { Feeding } from '../../domain/entities/feeding';
import type { Harvest } from '../../domain/entities/harvest';
import type { Hive } from '../../domain/entities/hive';
import type { Inspection } from '../../domain/entities/inspection';
import type { Treatment } from '../../domain/entities/treatment';
import { csvFileName, toCsv } from '../../domain/export/csv-format';
import { calendarDateOf, compareCalendarDates } from '../../domain/shared/timestamps';
import type { Clock } from '../../lib/clock';
import { withServiceErrors } from '../../lib/observability/withServiceErrors';

import {
  CSV_DATASETS,
  csvColumns,
  hiveContexts,
  type CsvDataset,
  type CsvExportTexts,
  type CsvRecords,
  type CsvRow,
  type HiveContext,
} from './csvExportColumns';

// Verileri CSV olarak dışa aktarma (TODO.md T6.6). Telefondaki yerel veritabanından okur (çevrimdışı
// çalışır), seçilen veri kümesini süzer, CSV'ye çevirir (`src/domain/export/csv-format.ts`), dosyaya
// yazar ve paylaşım penceresini açar. Ekrandan bağımsızdır: dosya yazma ve paylaşım dışarıdan verilir.

/** İşletmenin kayıtlarını okuyan kaynaklar (repository'lerin `listByBusiness` sorguları). */
export interface CsvExportSources {
  apiaries: (businessId: string) => Apiary[];
  hives: (businessId: string) => Hive[];
  inspections: (businessId: string) => Inspection[];
  treatments: (businessId: string) => Treatment[];
  feedings: (businessId: string) => Feeding[];
  harvests: (businessId: string) => Harvest[];
}

export interface CsvExportServiceDeps {
  sources: CsvExportSources;
  /** Metni geçici bir dosyaya UTF-8 yazar, dosyanın adresini döner. */
  writeFile: (fileName: string, content: string) => Promise<string>;
  /** Dosyayı paylaşım penceresiyle açar (WhatsApp, Drive, e-posta…). */
  share: (uri: string, title: string) => Promise<void>;
  clock: Clock;
}

/** Ekrandaki süzgeç. Tarihler dahildir; kovan listesinde tarih aralığı yok sayılır. */
export interface CsvExportFilter {
  /** Yalnızca bu arılığın kovanları (kovanın bugünkü arılığına göre); `null` hepsi. */
  apiaryId: string | null;
  from: string | null;
  to: string | null;
}

export const EMPTY_CSV_FILTER: CsvExportFilter = { apiaryId: null, from: null, to: null };

export interface CsvDocument {
  fileName: string;
  content: string;
  rowCount: number;
}

export type CsvExportResult =
  | { ok: true; uri: string; fileName: string; rowCount: number }
  | { ok: false; reason: 'invalid_range' | 'empty' };

const EMPTY_HIVE: HiveContext = { apiaryName: null, hiveNumber: null, hiveName: null };

/** Kaydın tarihi (süzme ve sıralama için takvim günü). */
const recordDay: { [D in Exclude<CsvDataset, 'hives'>]: (record: CsvRecords[D]) => string } = {
  inspections: (r) => calendarDateOf(new Date(r.inspectedAt)),
  treatments: (r) => r.startedOn,
  feedings: (r) => r.fedOn,
  harvests: (r) => r.harvestedOn,
};

const isInvalidRange = ({ from, to }: CsvExportFilter) =>
  from !== null && to !== null && compareCalendarDates(from, to) > 0;

const byText = (a: string | null, b: string | null) =>
  (a ?? '').localeCompare(b ?? '', 'tr', { sensitivity: 'base' });

const byHive = (a: HiveContext, b: HiveContext) =>
  byText(a.apiaryName, b.apiaryName) || (a.hiveNumber ?? 0) - (b.hiveNumber ?? 0);

export function createCsvExportService(deps: CsvExportServiceDeps) {
  function rowsOf<D extends CsvDataset>(
    businessId: string,
    dataset: D,
    filter: CsvExportFilter,
  ): CsvRow<CsvRecords[D]>[] {
    const hives = deps.sources.hives(businessId);
    const contexts = hiveContexts(deps.sources.apiaries(businessId), hives);
    const hiveApiary = new Map(hives.map((hive) => [hive.id, hive.apiaryId]));
    const inApiary = (hiveId: string) =>
      filter.apiaryId === null || hiveApiary.get(hiveId) === filter.apiaryId;

    if (dataset === 'hives') {
      return hives
        .filter((hive) => inApiary(hive.id))
        .map((hive) => ({ record: hive, hive: contexts.get(hive.id) ?? EMPTY_HIVE }))
        .sort((a, b) => byHive(a.hive, b.hive)) as CsvRow<CsvRecords[D]>[];
    }

    type Dated = Exclude<CsvDataset, 'hives'>;
    const day = recordDay[dataset as Dated] as (record: CsvRecords[Dated]) => string;
    const records = deps.sources[dataset as Dated](businessId) as CsvRecords[Dated][];
    return records
      .filter((record) => inApiary(record.hiveId))
      .filter((record) => {
        const d = day(record);
        return (
          (filter.from === null || compareCalendarDates(d, filter.from) >= 0) &&
          (filter.to === null || compareCalendarDates(d, filter.to) <= 0)
        );
      })
      .map((record) => ({
        record,
        hive: contexts.get(record.hiveId) ?? EMPTY_HIVE,
        day: day(record),
      }))
      .sort((a, b) => compareCalendarDates(a.day, b.day) || byHive(a.hive, b.hive))
      .map(({ record, hive }) => ({ record, hive })) as CsvRow<CsvRecords[D]>[];
  }

  function build(
    businessId: string,
    dataset: CsvDataset,
    filter: CsvExportFilter,
    texts: CsvExportTexts,
  ): CsvDocument {
    const rows = rowsOf(businessId, dataset, filter);
    return {
      fileName: csvFileName(texts.fileNames[dataset], calendarDateOf(deps.clock.now())),
      content: toCsv(rows, csvColumns(dataset, texts)),
      rowCount: rows.length,
    };
  }

  return withServiceErrors(
    {
      /** Süzgece göre her veri kümesinde kaç satır çıkacağı (ekranda önizleme için). */
      countRows(businessId: string, filter: CsvExportFilter): Record<CsvDataset, number> {
        const counts = {} as Record<CsvDataset, number>;
        for (const dataset of CSV_DATASETS) {
          counts[dataset] = isInvalidRange(filter) ? 0 : rowsOf(businessId, dataset, filter).length;
        }
        return counts;
      },

      /** CSV metnini üretir; dosya yazmaz. */
      buildCsv(
        businessId: string,
        dataset: CsvDataset,
        filter: CsvExportFilter,
        texts: CsvExportTexts,
      ): CsvDocument {
        return build(businessId, dataset, filter, texts);
      },

      /**
       * CSV'yi dosyaya yazar ve paylaşım penceresini açar. Başlangıç bitişten sonraysa ya da
       * süzgece uyan kayıt yoksa dosya yazılmaz; bu beklenen sonuçlar hata değildir.
       */
      async exportCsv(
        businessId: string,
        dataset: CsvDataset,
        filter: CsvExportFilter,
        texts: CsvExportTexts,
      ): Promise<CsvExportResult> {
        if (isInvalidRange(filter)) return { ok: false, reason: 'invalid_range' };
        const document = build(businessId, dataset, filter, texts);
        if (document.rowCount === 0) return { ok: false, reason: 'empty' };
        const uri = await deps.writeFile(document.fileName, document.content);
        await deps.share(uri, texts.shareTitle);
        return { ok: true, uri, fileName: document.fileName, rowCount: document.rowCount };
      },
    },
    { feature: 'export' },
  );
}

export type CsvExportService = ReturnType<typeof createCsvExportService>;
