import { act, fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { type QrScanView, useQrScan } from '../hooks/useQrScan';

import { ScannerScreen } from './ScannerScreen';

jest.mock('../hooks/useQrScan', () => ({ useQrScan: jest.fn() }));
const mockRouter = {
  back: jest.fn(),
  replace: jest.fn(),
  dismissTo: jest.fn(),
  canGoBack: jest.fn(() => true),
};
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
type CameraProps = { onBarcodeScanned: (r: { data: string }) => void; onMountError: () => void };
let mockCamera: CameraProps | null;
jest.mock('expo-camera', () => ({
  CameraView: (props: CameraProps) => {
    mockCamera = props;
    return null;
  },
}));

const mockUseQrScan = jest.mocked(useQrScan);
const view = (overrides: Partial<QrScanView> = {}): QrScanView => ({
  granted: true,
  canAskAgain: true,
  askPermission: jest.fn(),
  error: null,
  scan: jest.fn(),
  cameraFailed: jest.fn(),
  retry: jest.fn(),
  ...overrides,
});

beforeEach(() => {
  jest.clearAllMocks();
  mockCamera = null;
});

describe('ScannerScreen', () => {
  it('kameranın okuduğu kodu iletir; bulunan kovan tarayıcının yerine açılır', async () => {
    const qr = view();
    mockUseQrScan.mockReturnValue(qr);
    await renderWithProviders(<ScannerScreen />);

    await act(async () => mockCamera?.onBarcodeScanned({ data: 'kod' }));
    expect(qr.scan).toHaveBeenCalledWith('kod');

    const route = { pathname: '/hives/[id]' as const, params: { id: 'k1' } };
    mockUseQrScan.mock.calls[0]?.[0](route);
    expect(mockRouter.replace).toHaveBeenCalledWith(route);
  });

  it('toplu denetimden açıldıysa okunan kovanla denetim ekranına geri döner', async () => {
    mockUseQrScan.mockReturnValue(view());
    await renderWithProviders(<ScannerScreen purpose="session" />);

    mockUseQrScan.mock.calls[0]?.[0]({ pathname: '/hives/[id]', params: { id: 'k1' } });
    expect(mockRouter.dismissTo).toHaveBeenCalledWith({
      pathname: '/inspections/session',
      params: { hiveId: 'k1' },
    });
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });

  it.each([
    ['unknown', 'Bu bir kovan etiketi değil'],
    ['not_found', 'Kovan bulunamadı'],
    ['failed', 'Kovan açılamadı'],
    ['camera', 'Kamera açılamadı'],
  ] as const)('%s hatasını açıklar ve yeniden okutur', async (error, title) => {
    const qr = view({ error });
    mockUseQrScan.mockReturnValue(qr);
    await renderWithProviders(<ScannerScreen />);

    expect(screen.getByText(title)).toBeOnTheScreen();
    expect(mockCamera === null).toBe(error === 'camera');
    await fireEvent.press(screen.getByRole('button', { name: 'Tekrar okut' }));
    expect(qr.retry).toHaveBeenCalled();
  });

  it('izin yoksa kamera açılmaz; izin istenir ya da ayarlara yönlendirilir', async () => {
    const qr = view({ granted: false });
    mockUseQrScan.mockReturnValue(qr);
    const { rerender } = await renderWithProviders(<ScannerScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'İzin ver' }));
    expect(qr.askPermission).toHaveBeenCalled();
    expect(mockCamera).toBeNull();

    mockUseQrScan.mockReturnValue(view({ granted: false, canAskAgain: false }));
    await rerender(<ScannerScreen />);
    expect(screen.getByRole('button', { name: 'Ayarları aç' })).toBeOnTheScreen();
  });

  it('"Kapat" geri döner; geri yoksa Ana Sayfa’ya gider', async () => {
    mockUseQrScan.mockReturnValue(view());
    await renderWithProviders(<ScannerScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Kapat' }));
    expect(mockRouter.back).toHaveBeenCalled();

    mockRouter.canGoBack.mockReturnValueOnce(false);
    await fireEvent.press(screen.getByRole('button', { name: 'Kapat' }));
    expect(mockRouter.replace).toHaveBeenCalledWith('/');
  });
});
