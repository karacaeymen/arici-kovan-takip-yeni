import { IDS } from '@/test-utils/domain-fixtures';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { useDataExport, type DataExportView } from '../hooks/useDataExport';

import { ExportDataScreen } from './ExportDataScreen';

jest.mock('../hooks/useDataExport', () => ({ useDataExport: jest.fn() }));
const mockUseDataExport = jest.mocked(useDataExport);

const COUNTS = { hives: 12, inspections: 30, treatments: 4, feedings: 0, harvests: 2 };

const view = (overrides: Partial<DataExportView> = {}): DataExportView => ({
  loaded: true,
  apiaries: [
    { id: IDS.apiary2, name: 'Köy' },
    { id: IDS.apiary, name: 'Yayla' },
  ],
  values: { dataset: 'inspections', apiaryId: null, from: '', to: '' },
  errors: {},
  counts: COUNTS,
  selectedCount: 30,
  status: 'idle',
  result: null,
  change: jest.fn(),
  exportCsv: jest.fn(async () => undefined),
  ...overrides,
});

beforeEach(() => jest.clearAllMocks());

describe('ExportDataScreen', () => {
  it("süzgeci ve önizleme sayısını gösterir; seçimler hook'a gider", async () => {
    const v = view();
    mockUseDataExport.mockReturnValue(v);
    await renderWithProviders(<ExportDataScreen />);

    expect(screen.getByText('30 kayıt dışa aktarılacak')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Denetimler (30)' })).toBeSelected();
    expect(screen.getByRole('radio', { name: 'Tüm arılıklar' })).toBeChecked();

    await fireEvent.press(screen.getByRole('button', { name: 'İlaçlamalar (4)' }));
    expect(v.change).toHaveBeenCalledWith({ dataset: 'treatments' });
    await fireEvent.press(screen.getByRole('radio', { name: 'Yayla' }));
    expect(v.change).toHaveBeenCalledWith({ apiaryId: IDS.apiary });
    await fireEvent.changeText(screen.getByLabelText('Başlangıç tarihi'), '01.03.2026');
    expect(v.change).toHaveBeenCalledWith({ from: '01.03.2026' });
  });

  it("CSV'yi çevrilmiş sütun başlıkları ve kod adlarıyla ister", async () => {
    const v = view();
    mockUseDataExport.mockReturnValue(v);
    await renderWithProviders(<ExportDataScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'CSV oluştur ve paylaş' }));

    expect(v.exportCsv).toHaveBeenCalledTimes(1);
    const texts = jest.mocked(v.exportCsv).mock.calls[0]![0];
    expect(texts.shareTitle).toBe('Verileri paylaş');
    expect(texts.fileNames.harvests).toBe('Bal sağımları');
    expect(texts.headers.inspections.beeFrames).toBe('Arılı çerçeve');
    expect(texts.headers.feedings.hiveNumber).toBe('Kovan no');
    expect(texts.values.hiveStatus.active).toBe('Aktif');
    expect(texts.values.queenStatus.queenless).toBe('Kraliçesiz');
    expect(texts.values.feedUnit.l).toBe('L');
    expect(texts.values.yes).toBe('Evet');
    // Hiçbir başlık ya da ad çeviri anahtarı olarak kalmamalı.
    const all = [
      ...Object.values(texts.fileNames),
      ...Object.values(texts.headers).flatMap((h) => Object.values(h)),
      ...Object.values(texts.values).flatMap((v) =>
        typeof v === 'string' ? [v] : Object.values(v),
      ),
    ];
    expect(all.filter((text) => /^[a-z]+(\.[a-zA-Z_]+)+$/.test(text))).toEqual([]);
  });

  it('süzgeçte kayıt yoksa bunu söyler ve düğmeyi kapatır', async () => {
    mockUseDataExport.mockReturnValue(
      view({ values: { dataset: 'feedings', apiaryId: null, from: '', to: '' }, selectedCount: 0 }),
    );
    await renderWithProviders(<ExportDataScreen />);

    expect(screen.getByText('Bu süzgeçte kayıt yok')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'CSV oluştur ve paylaş' })).toBeDisabled();
  });

  it('dosya hazırlanırken süzgeci ve düğmeyi kilitler', async () => {
    mockUseDataExport.mockReturnValue(view({ status: 'exporting' }));
    await renderWithProviders(<ExportDataScreen />);

    expect(screen.getByText('Dosya hazırlanıyor…')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'CSV oluştur ve paylaş' })).toBeDisabled();
    expect(screen.getByRole('radio', { name: 'Köy' })).toBeDisabled();
  });

  it('hata olursa tekrar denetir; bitince dosya adını söyler', async () => {
    const v = view({ status: 'failed' });
    mockUseDataExport.mockReturnValue(v);
    const { rerender } = await renderWithProviders(<ExportDataScreen />);

    expect(screen.getByRole('alert')).toHaveTextContent('Dosya oluşturulamadı. Tekrar dene.');
    await fireEvent.press(screen.getByRole('button', { name: 'Tekrar dene' }));
    expect(v.exportCsv).toHaveBeenCalledTimes(1);

    mockUseDataExport.mockReturnValue(
      view({ status: 'done', result: { fileName: 'denetimler-2026-12-25.csv', rowCount: 30 } }),
    );
    await rerender(<ExportDataScreen />);
    expect(
      screen.getByText('30 kayıt denetimler-2026-12-25.csv dosyasına yazıldı.'),
    ).toBeOnTheScreen();
  });

  it('tarih hatalarını alanların altında gösterir', async () => {
    mockUseDataExport.mockReturnValue(
      view({ errors: { from: 'invalid', to: 'before_start' }, counts: null, selectedCount: null }),
    );
    await renderWithProviders(<ExportDataScreen />);

    expect(screen.getByText('Tarihi GG.AA.YYYY biçiminde yaz.')).toBeOnTheScreen();
    expect(screen.getByText('Bitiş tarihi başlangıçtan önce olamaz.')).toBeOnTheScreen();
    // Sayılar bilinmiyorken çipte yalnızca ad yazar.
    expect(screen.getByRole('button', { name: 'Denetimler' })).toBeOnTheScreen();
    expect(screen.queryByText(/dışa aktarılacak/)).toBeNull();
  });

  it('okuma bitmeden boş kalır', async () => {
    mockUseDataExport.mockReturnValue(view({ loaded: false }));
    await renderWithProviders(<ExportDataScreen />);
    expect(screen.queryByRole('button', { name: 'CSV oluştur ve paylaş' })).toBeNull();
  });
});
