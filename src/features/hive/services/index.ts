import { randomUUID } from 'expo-crypto';
import { printToFileAsync } from 'expo-print';
import { shareAsync } from 'expo-sharing';
import QRCode from 'qrcode';

import { getRepositories } from '../../../data/repositories';
import { systemClock } from '../../../lib/clock';

import { createHiveRelocationService, type HiveRelocationService } from './HiveRelocationService';
import { createHiveService, type HiveService } from './HiveService';
import { createPdfExportService, type PdfExportService } from './PdfExportService';

// Kovan servisinin gerçek bağımlılıklarla kurulduğu yer (TODO.md T2.3).

let service: HiveService | undefined;

export function getHiveService(): HiveService {
  if (!service) {
    const repositories = getRepositories(systemClock);
    service = createHiveService({
      hives: repositories.hives,
      apiaries: repositories.apiaries,
      businesses: repositories.businesses,
      createId: randomUUID,
      clock: systemClock,
    });
  }
  return service;
}

let relocationService: HiveRelocationService | undefined;

export function getHiveRelocationService(): HiveRelocationService {
  if (!relocationService) {
    const repositories = getRepositories(systemClock);
    relocationService = createHiveRelocationService({
      hives: repositories.hives,
      apiaries: repositories.apiaries,
      businesses: repositories.businesses,
      relocations: repositories.relocations,
      createId: randomUUID,
      clock: systemClock,
    });
  }
  return relocationService;
}

let pdfExportService: PdfExportService | undefined;

/** QR etiket PDF'i (T2.7): telefonun yazdırma motoru ve paylaşım penceresiyle. */
export function getPdfExportService(): PdfExportService {
  pdfExportService ??= createPdfExportService({
    qrSvg: (text) => QRCode.toString(text, { type: 'svg', errorCorrectionLevel: 'M', margin: 1 }),
    printToPdf: async (html) => (await printToFileAsync({ html })).uri,
    share: (uri, title) =>
      shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: title }),
  });
  return pdfExportService;
}

export type { PdfExportService, QrLabel, QrLabelTexts } from './PdfExportService';
export {
  QR_LABEL_LAYOUT_IDS,
  QR_LABEL_LAYOUTS,
  type QrLabelLayoutId,
} from '../../../domain/hive/qr-label-layout';
export type {
  HiveRelocationService,
  RelocationErrors,
  RelocationResult,
} from './HiveRelocationService';
export {
  EMPTY_HIVE_FORM,
  type HiveApiary,
  type HiveBulkResult,
  type HiveFormErrors,
  type HiveFormValues,
  type HiveRangeValues,
  type HiveSaveResult,
  type HiveService,
} from './HiveService';
export {
  countHivesByStatus,
  DEFAULT_HIVE_FILTER,
  filterHives,
  HIVE_STATUS_FILTERS,
  type HiveFilter,
  type HiveStatusFilter,
} from '../../../domain/hive/hive-filter';
export {
  BULK_HIVE_MAX,
  type HiveNumberError,
  type HiveRangeErrors,
} from '../../../domain/hive/hive-numbering';
