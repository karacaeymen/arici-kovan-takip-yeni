import { t, type TranslationKey } from '../../../i18n';

// CSV'ye giren metinler (TODO.md T6.6): sütun başlıkları, kodların okunur adları, dosya adı ve
// paylaşım başlığı. `CsvExportService` `i18n` bilmediği için ekran bunları buradan doldurup verir.
// Sütun sırası serviste (`csvExportColumns.ts`); bir sütun eklenirse buradaki liste ve
// `tr.json` → `settings.export.columns` de güncellenir (eksik başlığı tip denetimi yakalar).

export const EXPORT_DATASETS = [
  'hives',
  'inspections',
  'treatments',
  'feedings',
  'harvests',
] as const;
export type ExportDatasetValue = (typeof EXPORT_DATASETS)[number];

const COLUMNS = {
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
} as const;

type ColumnKey = (typeof COLUMNS)[ExportDatasetValue][number];

function labels<K extends string>(
  codes: readonly K[],
  key: (code: K) => TranslationKey,
): Record<K, string> {
  return Object.fromEntries(codes.map((code) => [code, t(key(code))])) as Record<K, string>;
}

const column = (key: ColumnKey): TranslationKey => `settings.export.columns.${key}`;

/** Veri kümesinin ekrandaki adı (dosya adının başı da budur). */
export const datasetLabel = (dataset: ExportDatasetValue) =>
  t(`settings.export.datasets.${dataset}`);

export function csvExportTexts() {
  return {
    shareTitle: t('settings.export.shareTitle'),
    fileNames: labels(EXPORT_DATASETS, (d) => `settings.export.datasets.${d}`),
    headers: {
      hives: labels(COLUMNS.hives, column),
      inspections: labels(COLUMNS.inspections, column),
      treatments: labels(COLUMNS.treatments, column),
      feedings: labels(COLUMNS.feedings, column),
      harvests: labels(COLUMNS.harvests, column),
    },
    values: {
      hiveStatus: labels(['active', 'dead', 'sold', 'merged'], (c) => `hive.status.${c}`),
      queenStatus: labels(
        ['seen', 'eggs_seen', 'not_seen', 'queenless'],
        (c) => `inspection.queen.${c}`,
      ),
      varroaMethod: labels(
        ['alcohol_wash', 'sugar_roll', 'sticky_board'],
        (c) => `inspection.varroa.${c}`,
      ),
      temperament: labels(['calm', 'nervous', 'aggressive'], (c) => `inspection.temperament.${c}`),
      feedType: labels(
        ['sugar_syrup', 'fondant', 'pollen_patty', 'honey', 'other'],
        (c) => `feeding.type.${c}`,
      ),
      feedUnit: labels(['kg', 'l'], (c) => `feeding.unit.${c}`),
      yes: t('settings.export.yes'),
      no: t('settings.export.no'),
    },
  };
}
