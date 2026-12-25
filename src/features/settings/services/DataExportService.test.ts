import { createRepositories } from '../../../data/repositories';
import { createFixedClock } from '../../../lib/clock';
import type { CsvExportTexts } from '../../../services/export/csvExportColumns';
import { IDS } from '../../../test-utils/domain-fixtures';
import { createTestDatabase } from '../../../test-utils/test-database';

import {
  createDataExportService,
  EMPTY_DATA_EXPORT_FORM,
  type DataExportFormValues,
} from './DataExportService';

jest.mock('expo-sqlite', () => ({ openDatabaseSync: jest.fn() }));

const COUNTS = { hives: 3, inspections: 5, treatments: 0, feedings: 2, harvests: 1 };
const TEXTS = { shareTitle: 'Paylaş' } as unknown as CsvExportTexts;

function setup() {
  const repos = createRepositories(createTestDatabase(), createFixedClock('2026-12-25T09:00:00Z'));
  const csv = {
    countRows: jest.fn(() => COUNTS),
    exportCsv: jest.fn(async () => ({
      ok: true as const,
      uri: 'file:///cache/denetimler-2026-12-25.csv',
      fileName: 'denetimler-2026-12-25.csv',
      rowCount: 5,
    })),
  };
  const service = createDataExportService({
    businesses: repos.businesses,
    apiaries: repos.apiaries,
    csv,
  });
  return { repos, csv, service };
}

const form = (patch: Partial<DataExportFormValues>): DataExportFormValues => ({
  ...EMPTY_DATA_EXPORT_FORM,
  ...patch,
});

describe('DataExportService', () => {
  it('kullanıcının işletmesini ve arılıklarını ada göre okur', () => {
    const { repos, service } = setup();
    repos.businesses.create({ id: IDS.business, ownerId: IDS.user, name: 'Karaca Arıcılık' });
    for (const [id, name] of [
      [IDS.apiary2, 'Yayla'],
      [IDS.apiary, 'Köy'],
    ] as const) {
      repos.apiaries.create({
        id,
        businessId: IDS.business,
        name,
        climateProfileCode: null,
        latitude: null,
        longitude: null,
        locationSource: null,
        notes: null,
      });
    }

    expect(
      service
        .watchBusinesses(IDS.user)
        .all()
        .map((b) => b.id),
    ).toEqual([IDS.business]);
    expect(
      service
        .watchApiaries(IDS.business)
        .all()
        .map((a) => a.name),
    ).toEqual(['Köy', 'Yayla']);
  });

  it('yazılan tarihleri süzgece çevirir; boş tarih sınır koymaz', () => {
    const { csv, service } = setup();

    expect(service.countRows(IDS.business, form({}))).toEqual(COUNTS);
    expect(csv.countRows).toHaveBeenLastCalledWith(IDS.business, {
      apiaryId: null,
      from: null,
      to: null,
    });

    service.countRows(
      IDS.business,
      form({ apiaryId: IDS.apiary, from: '1.3.2026', to: ' 31.12.2026 ' }),
    );
    expect(csv.countRows).toHaveBeenLastCalledWith(IDS.business, {
      apiaryId: IDS.apiary,
      from: '2026-03-01',
      to: '2026-12-31',
    });
  });

  it('yazılamayan tarihte ve ters aralıkta hata verir, satır saymaz', () => {
    const { csv, service } = setup();

    expect(service.validate(form({ from: '31.02.2026', to: '12.2026' }))).toEqual({
      from: 'invalid',
      to: 'invalid',
    });
    expect(service.validate(form({ from: '10.12.2026', to: '01.12.2026' }))).toEqual({
      to: 'before_start',
    });
    expect(service.validate(form({ from: '01.12.2026', to: '01.12.2026' }))).toEqual({});
    expect(service.countRows(IDS.business, form({ from: '1.1' }))).toBeNull();
    expect(csv.countRows).not.toHaveBeenCalled();
  });

  it('CSV yazıp paylaşır; seçilen veri kümesini ve süzgeci geçirir', async () => {
    const { csv, service } = setup();

    const result = await service.exportCsv(
      IDS.business,
      form({ dataset: 'feedings', from: '01.01.2026' }),
      TEXTS,
    );

    expect(result).toEqual({ ok: true, fileName: 'denetimler-2026-12-25.csv', rowCount: 5 });
    expect(csv.exportCsv).toHaveBeenCalledWith(
      IDS.business,
      'feedings',
      { apiaryId: null, from: '2026-01-01', to: null },
      TEXTS,
    );
  });

  it('tarih hatasında dosya yazmaz; boş sonucu ve ters aralığı bildirir', async () => {
    const { csv, service } = setup();

    expect(await service.exportCsv(IDS.business, form({ to: 'dün' }), TEXTS)).toEqual({
      ok: false,
      reason: 'invalid',
      errors: { to: 'invalid' },
    });
    expect(csv.exportCsv).not.toHaveBeenCalled();

    csv.exportCsv.mockResolvedValueOnce({ ok: false, reason: 'empty' } as never);
    expect(await service.exportCsv(IDS.business, form({}), TEXTS)).toEqual({
      ok: false,
      reason: 'empty',
    });

    csv.exportCsv.mockResolvedValueOnce({ ok: false, reason: 'invalid_range' } as never);
    expect(await service.exportCsv(IDS.business, form({}), TEXTS)).toEqual({
      ok: false,
      reason: 'invalid',
      errors: { to: 'before_start' },
    });
  });

  it('dosya yazılamazsa hatayı iletir', async () => {
    const { csv, service } = setup();
    csv.exportCsv.mockRejectedValueOnce(new Error('disk dolu'));
    await expect(service.exportCsv(IDS.business, form({}), TEXTS)).rejects.toThrow('disk dolu');
  });
});
