import type { Apiary } from '../../domain/entities/apiary';
import type { Feeding } from '../../domain/entities/feeding';
import type { Harvest } from '../../domain/entities/harvest';
import type { Hive } from '../../domain/entities/hive';
import type { Inspection } from '../../domain/entities/inspection';
import type { Treatment } from '../../domain/entities/treatment';
import { createFixedClock } from '../../lib/clock';
import { IDS, SYNC_META } from '../../test-utils/domain-fixtures';

import type { CsvExportTexts } from './csvExportColumns';
import {
  createCsvExportService,
  EMPTY_CSV_FILTER,
  type CsvExportSources,
} from './CsvExportService';

const B = IDS.business;
const meta = { businessId: B, ...SYNC_META };

const apiary = (id: string, name: string): Apiary => ({
  ...meta,
  id,
  name,
  climateProfileCode: null,
  latitude: null,
  longitude: null,
  locationSource: null,
  notes: null,
});

const hive = (id: string, apiaryId: string, number: number, notes: string | null = null): Hive => ({
  ...meta,
  id,
  apiaryId,
  number,
  name: null,
  status: 'active',
  notes,
});

const feeding = (id: string, hiveId: string, fedOn: string, amount: number): Feeding => ({
  ...meta,
  id,
  hiveId,
  fedOn,
  feedType: 'sugar_syrup',
  amount,
  unit: 'l',
  notes: null,
});

const H1 = 'hive-1';
const H2 = 'hive-2';
const H3 = 'hive-3';

const TEXTS: CsvExportTexts = {
  shareTitle: 'Verileri paylaş',
  fileNames: {
    hives: 'Kovanlar',
    inspections: 'Denetimler',
    treatments: 'İlaçlamalar',
    feedings: 'Beslemeler',
    harvests: 'Bal sağımları',
  },
  headers: {
    hives: { apiary: 'Arılık', number: 'No', name: 'Ad', status: 'Durum', notes: 'Not' },
    inspections: {
      apiary: 'Arılık',
      hiveNumber: 'Kovan',
      inspectedAt: 'Zaman',
      beeFrames: 'Arılı',
      broodFrames: 'Yavrulu',
      honeyFrames: 'Ballı',
      queenStatus: 'Kraliçe',
      varroaMethod: 'Yöntem',
      varroaMiteCount: 'Akar',
      varroaSampleSize: 'Örnek',
      temperament: 'Huy',
      notes: 'Not',
    },
    treatments: {
      apiary: 'Arılık',
      hiveNumber: 'Kovan',
      product: 'Ürün',
      startedOn: 'Başlangıç',
      endedOn: 'Bitiş',
      dose: 'Doz',
      withdrawalDays: 'Arınma',
      notes: 'Not',
    },
    feedings: {
      apiary: 'Arılık',
      hiveNumber: 'Kovan',
      fedOn: 'Tarih',
      feedType: 'Besin',
      amount: 'Miktar',
      unit: 'Birim',
      notes: 'Not',
    },
    harvests: {
      apiary: 'Arılık',
      hiveNumber: 'Kovan',
      harvestedOn: 'Tarih',
      frameCount: 'Çerçeve',
      weightKg: 'Kg',
      withdrawalWarningAcknowledged: 'Uyarıya rağmen',
      notes: 'Not',
    },
  },
  values: {
    hiveStatus: { active: 'Aktif', dead: 'Öldü', sold: 'Satıldı', merged: 'Birleşti' },
    queenStatus: {
      seen: 'Görüldü',
      eggs_seen: 'Yumurta',
      not_seen: 'Görülmedi',
      queenless: 'Kraliçesiz',
    },
    varroaMethod: { alcohol_wash: 'Yıkama', sugar_roll: 'Pudra', sticky_board: 'Tabla' },
    temperament: { calm: 'Sakin', nervous: 'Sinirli', aggressive: 'Saldırgan' },
    feedType: {
      sugar_syrup: 'Şurup',
      fondant: 'Kek',
      pollen_patty: 'Polen',
      honey: 'Bal',
      other: 'Diğer',
    },
    feedUnit: { kg: 'kg', l: 'L' },
    yes: 'Evet',
    no: 'Hayır',
  },
};

function setup(overrides: Partial<CsvExportSources> = {}) {
  const sources: CsvExportSources = {
    apiaries: () => [apiary(IDS.apiary, 'Yayla'), apiary(IDS.apiary2, 'Ova')],
    hives: () => [
      hive(H1, IDS.apiary, 2, '=HYPERLINK("x")'),
      hive(H2, IDS.apiary, 1),
      hive(H3, IDS.apiary2, 5),
    ],
    inspections: () => [],
    treatments: () => [],
    feedings: () => [
      feeding('f1', H1, '2026-09-10', 1.5),
      feeding('f2', H3, '2026-08-01', 2),
      feeding('f3', H2, '2026-09-10', 1),
      feeding('f4', 'silinmis-kovan', '2026-07-01', 3),
    ],
    harvests: () => [],
    ...overrides,
  };
  const writeFile = jest.fn(async (name: string) => `file:///cache/${name}`);
  const share = jest.fn(async () => undefined);
  const service = createCsvExportService({
    sources,
    writeFile,
    share,
    clock: createFixedClock(new Date(2026, 11, 25, 10)),
  });
  return { service, writeFile, share };
}

const lines = (content: string) => content.replace('\uFEFF', '').trimEnd().split('\r\n');

describe('CsvExportService', () => {
  it('beslemeleri tarihe, sonra arılık ve kovan numarasına göre sıralar; silinmiş kovanı boş yazar', () => {
    const { service } = setup();
    const doc = service.buildCsv(B, 'feedings', EMPTY_CSV_FILTER, TEXTS);
    expect(doc.fileName).toBe('beslemeler-2026-12-25.csv');
    expect(doc.rowCount).toBe(4);
    expect(lines(doc.content)).toEqual([
      'Arılık;Kovan;Tarih;Besin;Miktar;Birim;Not',
      ';;2026-07-01;Şurup;3;L;',
      'Ova;5;2026-08-01;Şurup;2;L;',
      'Yayla;1;2026-09-10;Şurup;1;L;',
      'Yayla;2;2026-09-10;Şurup;1,5;L;',
    ]);
  });

  it('arılık ve tarih aralığıyla süzer (sınır günler dahil)', () => {
    const { service } = setup();
    const doc = service.buildCsv(
      B,
      'feedings',
      { apiaryId: IDS.apiary, from: '2026-08-01', to: '2026-09-10' },
      TEXTS,
    );
    expect(lines(doc.content).slice(1)).toEqual([
      'Yayla;1;2026-09-10;Şurup;1;L;',
      'Yayla;2;2026-09-10;Şurup;1,5;L;',
    ]);
  });

  it('kovan listesinde tarih aralığını yok sayar ve formül gibi notu etkisizleştirir', () => {
    const { service } = setup();
    const doc = service.buildCsv(
      B,
      'hives',
      { apiaryId: null, from: '2030-01-01', to: null },
      TEXTS,
    );
    expect(lines(doc.content)).toEqual([
      'Arılık;No;Ad;Durum;Not',
      'Ova;5;;Aktif;',
      'Yayla;1;;Aktif;',
      `Yayla;2;;Aktif;"'=HYPERLINK(""x"")"`,
    ]);
  });

  it('denetimde zamanı yerel saatle, kodları okunur adlarla yazar', () => {
    const inspection: Inspection = {
      ...meta,
      id: 'i1',
      hiveId: H2,
      sessionId: null,
      inspectedAt: new Date(2026, 4, 12, 9, 5).toISOString(),
      beeFrames: 8,
      broodFrames: 5,
      honeyFrames: null,
      queenStatus: 'eggs_seen',
      varroaMethod: 'alcohol_wash',
      varroaMiteCount: 6,
      varroaSampleSize: 300,
      temperament: null,
      notes: 'güçlü; sakin',
    };
    const { service } = setup({ inspections: () => [inspection] });
    const doc = service.buildCsv(
      B,
      'inspections',
      { ...EMPTY_CSV_FILTER, from: '2026-05-12', to: '2026-05-12' },
      TEXTS,
    );
    expect(lines(doc.content)[1]).toBe(
      'Yayla;1;2026-05-12 09:05;8;5;;Yumurta;Yıkama;6;300;;"güçlü; sakin"',
    );
  });

  it('ilaçlama ve bal sağımı sütunlarını yazar', () => {
    const treatment: Treatment = {
      ...meta,
      id: 't1',
      hiveId: H3,
      productCode: 'apivar',
      startedOn: '2026-08-15',
      endedOn: null,
      dose: '2 şerit',
      withdrawalDays: 0,
      notes: null,
    };
    const harvest: Harvest = {
      ...meta,
      id: 'h1',
      hiveId: H1,
      harvestedOn: '2026-07-20',
      frameCount: null,
      weightKg: 12.5,
      withdrawalWarningAcknowledged: true,
      notes: null,
    };
    const { service } = setup({ treatments: () => [treatment], harvests: () => [harvest] });
    expect(lines(service.buildCsv(B, 'treatments', EMPTY_CSV_FILTER, TEXTS).content)[1]).toBe(
      'Ova;5;apivar;2026-08-15;;2 şerit;0;',
    );
    expect(lines(service.buildCsv(B, 'harvests', EMPTY_CSV_FILTER, TEXTS).content)[1]).toBe(
      'Yayla;2;2026-07-20;;12,5;Evet;',
    );
  });

  it('satır sayılarını verir; ters aralıkta hepsi sıfır', () => {
    const { service } = setup();
    expect(service.countRows(B, EMPTY_CSV_FILTER)).toEqual({
      hives: 3,
      inspections: 0,
      treatments: 0,
      feedings: 4,
      harvests: 0,
    });
    expect(
      service.countRows(B, { apiaryId: null, from: '2026-10-01', to: '2026-09-01' }).feedings,
    ).toBe(0);
  });

  it('CSV dosyasını yazar ve paylaşım penceresini açar', async () => {
    const { service, writeFile, share } = setup();
    const result = await service.exportCsv(B, 'feedings', EMPTY_CSV_FILTER, TEXTS);
    expect(result).toEqual({
      ok: true,
      uri: 'file:///cache/beslemeler-2026-12-25.csv',
      fileName: 'beslemeler-2026-12-25.csv',
      rowCount: 4,
    });
    expect(writeFile).toHaveBeenCalledWith(
      'beslemeler-2026-12-25.csv',
      expect.stringMatching(/^\uFEFFArılık;/),
    );
    expect(share).toHaveBeenCalledWith(
      'file:///cache/beslemeler-2026-12-25.csv',
      'Verileri paylaş',
    );
  });

  it('ters aralıkta ya da kayıt yokken dosya yazmaz', async () => {
    const { service, writeFile, share } = setup();
    await expect(
      service.exportCsv(
        B,
        'feedings',
        { apiaryId: null, from: '2026-10-01', to: '2026-09-01' },
        TEXTS,
      ),
    ).resolves.toEqual({ ok: false, reason: 'invalid_range' });
    await expect(service.exportCsv(B, 'harvests', EMPTY_CSV_FILTER, TEXTS)).resolves.toEqual({
      ok: false,
      reason: 'empty',
    });
    expect(writeFile).not.toHaveBeenCalled();
    expect(share).not.toHaveBeenCalled();
  });

  it('dosya yazılamazsa hatayı iletir ve paylaşmaz', async () => {
    const { service, writeFile, share } = setup();
    writeFile.mockRejectedValueOnce(new Error('disk dolu'));
    await expect(service.exportCsv(B, 'hives', EMPTY_CSV_FILTER, TEXTS)).rejects.toThrow(
      'disk dolu',
    );
    expect(share).not.toHaveBeenCalled();
  });
});
