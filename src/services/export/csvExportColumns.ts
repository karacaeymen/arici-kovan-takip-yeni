import type { Apiary } from '../../domain/entities/apiary';
import type { Feeding, FeedType, FeedUnit } from '../../domain/entities/feeding';
import type { Harvest } from '../../domain/entities/harvest';
import type { Hive, HiveStatus } from '../../domain/entities/hive';
import type {
  Inspection,
  QueenStatus,
  Temperament,
  VarroaMethod,
} from '../../domain/entities/inspection';
import type { Treatment } from '../../domain/entities/treatment';
import { formatCsvDateTime, type CsvCell, type CsvColumn } from '../../domain/export/csv-format';

// Dışa aktarılan her veri kümesinin sütunları (TODO.md T6.6). Sütun başlıkları ve kod değerlerinin
// okunur adları çeviriden gelir (servis `i18n` bilmez); sıra burada sabittir.

export const CSV_DATASETS = ['hives', 'inspections', 'treatments', 'feedings', 'harvests'] as const;
export type CsvDataset = (typeof CSV_DATASETS)[number];

/** Her kaydın yanında yazılan kovan bilgisi (kovan silinmişse alanlar boş kalır). */
export interface HiveContext {
  apiaryName: string | null;
  hiveNumber: number | null;
  hiveName: string | null;
}

type Row<T> = { record: T; hive: HiveContext };

const COLUMN_KEYS = {
  hives: ['apiary', 'number', 'name', 'status', 'notes'],
  inspections: [
    'apiary',
    'hiveNumber',
    'inspectedAt',
    'beeFrames',
    'broodFrames',
    'honeyFrames',
    'queenStatus',
    'varroaMethod',
    'varroaMiteCount',
    'varroaSampleSize',
    'temperament',
    'notes',
  ],
  treatments: [
    'apiary',
    'hiveNumber',
    'product',
    'startedOn',
    'endedOn',
    'dose',
    'withdrawalDays',
    'notes',
  ],
  feedings: ['apiary', 'hiveNumber', 'fedOn', 'feedType', 'amount', 'unit', 'notes'],
  harvests: [
    'apiary',
    'hiveNumber',
    'harvestedOn',
    'frameCount',
    'weightKg',
    'withdrawalWarningAcknowledged',
    'notes',
  ],
} as const satisfies Record<CsvDataset, readonly string[]>;

/** CSV'ye giren, kullanıcıya görünen metinler; ekran bunları `tr.json`'dan doldurur. */
export interface CsvExportTexts {
  /** Paylaşım penceresinin başlığı. */
  shareTitle: string;
  /** Dosya adının başı (ör. "Denetimler"); ad ASCII'ye sadeleştirilir. */
  fileNames: Record<CsvDataset, string>;
  headers: { [D in CsvDataset]: Record<(typeof COLUMN_KEYS)[D][number], string> };
  values: {
    hiveStatus: Record<HiveStatus, string>;
    queenStatus: Record<QueenStatus, string>;
    varroaMethod: Record<VarroaMethod, string>;
    temperament: Record<Temperament, string>;
    feedType: Record<FeedType, string>;
    feedUnit: Record<FeedUnit, string>;
    yes: string;
    no: string;
  };
}

type Values = CsvExportTexts['values'];
type CellMap<D extends CsvDataset, T> = Record<
  (typeof COLUMN_KEYS)[D][number],
  (row: Row<T>, values: Values) => CsvCell
>;

const label = <K extends string>(names: Record<K, string>, code: K | null) =>
  code === null ? null : names[code];

const hiveCells: CellMap<'hives', Hive> = {
  apiary: ({ hive }) => hive.apiaryName,
  number: ({ record }) => record.number,
  name: ({ record }) => record.name,
  status: ({ record }, v) => label(v.hiveStatus, record.status),
  notes: ({ record }) => record.notes,
};

const inspectionCells: CellMap<'inspections', Inspection> = {
  apiary: ({ hive }) => hive.apiaryName,
  hiveNumber: ({ hive }) => hive.hiveNumber,
  inspectedAt: ({ record }) => formatCsvDateTime(record.inspectedAt),
  beeFrames: ({ record }) => record.beeFrames,
  broodFrames: ({ record }) => record.broodFrames,
  honeyFrames: ({ record }) => record.honeyFrames,
  queenStatus: ({ record }, v) => label(v.queenStatus, record.queenStatus),
  varroaMethod: ({ record }, v) => label(v.varroaMethod, record.varroaMethod),
  varroaMiteCount: ({ record }) => record.varroaMiteCount,
  varroaSampleSize: ({ record }) => record.varroaSampleSize,
  temperament: ({ record }, v) => label(v.temperament, record.temperament),
  notes: ({ record }) => record.notes,
};

const treatmentCells: CellMap<'treatments', Treatment> = {
  apiary: ({ hive }) => hive.apiaryName,
  hiveNumber: ({ hive }) => hive.hiveNumber,
  product: ({ record }) => record.productCode,
  startedOn: ({ record }) => record.startedOn,
  endedOn: ({ record }) => record.endedOn,
  dose: ({ record }) => record.dose,
  withdrawalDays: ({ record }) => record.withdrawalDays,
  notes: ({ record }) => record.notes,
};

const feedingCells: CellMap<'feedings', Feeding> = {
  apiary: ({ hive }) => hive.apiaryName,
  hiveNumber: ({ hive }) => hive.hiveNumber,
  fedOn: ({ record }) => record.fedOn,
  feedType: ({ record }, v) => label(v.feedType, record.feedType),
  amount: ({ record }) => record.amount,
  unit: ({ record }, v) => label(v.feedUnit, record.unit),
  notes: ({ record }) => record.notes,
};

const harvestCells: CellMap<'harvests', Harvest> = {
  apiary: ({ hive }) => hive.apiaryName,
  hiveNumber: ({ hive }) => hive.hiveNumber,
  harvestedOn: ({ record }) => record.harvestedOn,
  frameCount: ({ record }) => record.frameCount,
  weightKg: ({ record }) => record.weightKg,
  withdrawalWarningAcknowledged: ({ record }, v) =>
    record.withdrawalWarningAcknowledged ? v.yes : v.no,
  notes: ({ record }) => record.notes,
};

export interface CsvRecords {
  hives: Hive;
  inspections: Inspection;
  treatments: Treatment;
  feedings: Feeding;
  harvests: Harvest;
}

const CELLS: { [D in CsvDataset]: CellMap<D, CsvRecords[D]> } = {
  hives: hiveCells,
  inspections: inspectionCells,
  treatments: treatmentCells,
  feedings: feedingCells,
  harvests: harvestCells,
};

/** Veri kümesinin sütunları, başlıkları çeviriden. */
export function csvColumns<D extends CsvDataset>(
  dataset: D,
  texts: CsvExportTexts,
): CsvColumn<Row<CsvRecords[D]>>[] {
  const cells = CELLS[dataset] as Record<string, (row: Row<CsvRecords[D]>, v: Values) => CsvCell>;
  const headers = texts.headers[dataset] as Record<string, string>;
  return COLUMN_KEYS[dataset].map((key: string) => ({
    header: headers[key] ?? key,
    value: (row: Row<CsvRecords[D]>) => cells[key]?.(row, texts.values),
  }));
}

/** Kovan kimliğinden arılık adı ve kovan numarasına. */
export function hiveContexts(
  apiaries: readonly Apiary[],
  hives: readonly Hive[],
): Map<string, HiveContext> {
  const apiaryNames = new Map(apiaries.map((apiary) => [apiary.id, apiary.name]));
  return new Map(
    hives.map((hive) => [
      hive.id,
      {
        apiaryName: apiaryNames.get(hive.apiaryId) ?? null,
        hiveNumber: hive.number,
        hiveName: hive.name,
      },
    ]),
  );
}

export type { Row as CsvRow };
