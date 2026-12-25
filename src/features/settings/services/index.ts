import { getRepositories } from '../../../data/repositories';
import { systemClock } from '../../../lib/clock';
import { getCsvExportService } from '../../../services/export';

import { createDataExportService, type DataExportService } from './DataExportService';

// Ayarlar servislerinin gerçek bağımlılıklarla kurulduğu yer.

let dataExportService: DataExportService | undefined;

/** Verileri dışa aktarma ekranı (T6.6). */
export function getDataExportService(): DataExportService {
  if (!dataExportService) {
    const repositories = getRepositories(systemClock);
    dataExportService = createDataExportService({
      businesses: repositories.businesses,
      apiaries: repositories.apiaries,
      csv: getCsvExportService(),
    });
  }
  return dataExportService;
}

export {
  EMPTY_DATA_EXPORT_FORM,
  type DataExportFormErrors,
  type DataExportFormValues,
  type DataExportResult,
  type DataExportService,
} from './DataExportService';
