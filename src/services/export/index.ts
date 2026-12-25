import { File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';

import { getRepositories } from '../../data/repositories';
import { systemClock } from '../../lib/clock';

import { createCsvExportService, type CsvExportService } from './CsvExportService';

// CSV dışa aktarma servisinin gerçek bağımlılıklarla kurulduğu yer (TODO.md T6.6). Dosya
// uygulamanın önbellek klasörüne yazılır (aynı adlı eski dosyanın üstüne); telefon gerektiğinde siler.

let service: CsvExportService | undefined;

export function getCsvExportService(): CsvExportService {
  if (!service) {
    const repos = getRepositories(systemClock);
    service = createCsvExportService({
      sources: {
        apiaries: (id) => repos.apiaries.listByBusiness(id),
        hives: (id) => repos.hives.listByBusiness(id),
        inspections: (id) => repos.inspections.watchByBusiness(id).all(),
        treatments: (id) => repos.treatments.watchByBusiness(id).all(),
        feedings: (id) => repos.feedings.listByBusiness(id),
        harvests: (id) => repos.harvests.watchByBusiness(id).all(),
      },
      writeFile: async (fileName, content) => {
        const file = new File(Paths.cache, fileName);
        file.create({ overwrite: true });
        await file.write(content);
        return file.uri;
      },
      share: (uri, title) =>
        shareAsync(uri, {
          mimeType: 'text/csv',
          UTI: 'public.comma-separated-values-text',
          dialogTitle: title,
        }),
      clock: systemClock,
    });
  }
  return service;
}

export {
  EMPTY_CSV_FILTER,
  type CsvDocument,
  type CsvExportFilter,
  type CsvExportResult,
  type CsvExportService,
} from './CsvExportService';
export { CSV_DATASETS, type CsvDataset, type CsvExportTexts } from './csvExportColumns';
