import { IDS } from '@/test-utils/domain-fixtures';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { useQrPrint, type QrPrintView } from '../hooks/useQrPrint';

import { QrPrintScreen } from './QrPrintScreen';

jest.mock('../hooks/useQrPrint', () => ({ useQrPrint: jest.fn() }));
const mockUseQrPrint = jest.mocked(useQrPrint);

const view = (overrides: Partial<QrPrintView> = {}): QrPrintView => ({
  loaded: true,
  labels: [
    { hiveId: IDS.hive, number: 7, caption: 'Yayla' },
    { hiveId: IDS.record, number: 8, caption: 'Yayla' },
  ],
  pageCount: 1,
  layout: 'large',
  setLayout: jest.fn(),
  previewSvg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"></svg>',
  status: 'idle',
  exportPdf: jest.fn(async () => true),
  ...overrides,
});

beforeEach(() => jest.clearAllMocks());

describe('QrPrintScreen', () => {
  it('ilk etiketin önizlemesini ve sayfa sayısını gösterir; düzen seçilir, PDF istenir', async () => {
    const v = view();
    mockUseQrPrint.mockReturnValue(v);
    await renderWithProviders(<QrPrintScreen hiveIds={[IDS.hive, IDS.record]} />);

    expect(mockUseQrPrint).toHaveBeenCalledWith([IDS.hive, IDS.record]);
    expect(screen.getByText('2 kovan için etiket')).toBeOnTheScreen();
    expect(screen.getByLabelText('No. 7 kovanının etiket önizlemesi')).toBeOnTheScreen();
    expect(screen.getByText('1 sayfa A4')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('radio', { name: 'Küçük (sayfada 21)' }));
    expect(v.setLayout).toHaveBeenCalledWith('small');
    await fireEvent.press(screen.getByRole('button', { name: 'PDF oluştur ve paylaş' }));
    expect(v.exportPdf).toHaveBeenCalledWith({
      number: 'No. {{number}}',
      title: 'Kovan QR etiketleri',
    });
  });

  it('PDF oluşturulamadıysa hatayı gösterir', async () => {
    mockUseQrPrint.mockReturnValue(view({ status: 'failed' }));
    await renderWithProviders(<QrPrintScreen hiveIds={[IDS.hive]} />);
    expect(screen.getByText('PDF oluşturulamadı. Tekrar dene.')).toBeOnTheScreen();
  });

  it('kovanlar bulunamazsa bunu söyler', async () => {
    mockUseQrPrint.mockReturnValue(view({ labels: [] }));
    await renderWithProviders(<QrPrintScreen hiveIds={[IDS.hive]} />);
    expect(screen.getByText('Kovan bulunamadı')).toBeOnTheScreen();
  });
});
