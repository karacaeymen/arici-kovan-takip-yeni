import { Alert } from 'react-native';

import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';
import { createNotificationSettingsView } from '@/test-utils/notification-settings-mock';
import { createSyncStatusView } from '@/test-utils/sync-status-mock';

import { useAccount } from '../hooks/useAccount';
import { useNotificationSettings } from '../hooks/useNotificationSettings';
import { useSyncStatus } from '../hooks/useSyncStatus';

import { SettingsScreen } from './SettingsScreen';

jest.mock('../hooks/useSyncStatus', () => ({ useSyncStatus: jest.fn() }));
jest.mock('../hooks/useAccount', () => ({ useAccount: jest.fn() }));
jest.mock('../hooks/useNotificationSettings', () => ({ useNotificationSettings: jest.fn() }));
const mockRouter = { push: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));

const mockUseSyncStatus = jest.mocked(useSyncStatus);
const mockUseNotifications = jest.mocked(useNotificationSettings);
const mockUseAccount = jest.mocked(useAccount);

function account(overrides: Partial<ReturnType<typeof useAccount>> = {}) {
  return {
    email: 'ali@ornek.com',
    signOut: jest.fn(async () => {}),
    signingOut: false,
    failed: false,
    ...overrides,
  };
}

describe('SettingsScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseSyncStatus.mockReturnValue(createSyncStatusView());
    mockUseAccount.mockReturnValue(account());
    mockUseNotifications.mockReturnValue(createNotificationSettingsView());
  });

  it('senkron durumunu özetler ve ayrıntı ekranına gider', async () => {
    mockUseSyncStatus.mockReturnValue(createSyncStatusView({ status: 'offline', pendingCount: 2 }));
    await renderWithProviders(<SettingsScreen />);

    await fireEvent.press(
      screen.getByRole('button', { name: 'Senkron durumu, İnternet yok · 2 kayıt bekliyor' }),
    );

    expect(mockRouter.push).toHaveBeenCalledWith('/settings/sync-status');
  });

  it('bildirim durumunu gerçekte gelecek saatle özetler ve ayar ekranına gider', async () => {
    mockUseNotifications.mockReturnValue(
      createNotificationSettingsView({ effectiveTime: '07:00' }),
    );
    await renderWithProviders(<SettingsScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Bildirimler, Açık · 07:00' }));

    expect(mockRouter.push).toHaveBeenCalledWith('/settings/notifications');
  });

  it('hatırlatma kapalıysa "Kapalı", açık ama izin yoksa izni söyler', async () => {
    const permission = { granted: false, canAskAgain: false };
    const view = createNotificationSettingsView({ permission });
    mockUseNotifications.mockReturnValue(view);
    const { rerender } = await renderWithProviders(<SettingsScreen />);
    expect(
      screen.getByRole('button', { name: 'Bildirimler, Telefonun bildirim izni kapalı' }),
    ).toBeTruthy();

    mockUseNotifications.mockReturnValue({
      ...view,
      settings: { ...view.settings!, taskReminders: false },
    });
    await rerender(<SettingsScreen />);
    expect(screen.getByRole('button', { name: 'Bildirimler, Kapalı' })).toBeTruthy();
  });

  it('verileri dışa aktarma ekranına gider', async () => {
    await renderWithProviders(<SettingsScreen />);

    await fireEvent.press(
      screen.getByRole('button', {
        name: "Verileri dışa aktar, Kayıtları Excel'de açılan CSV dosyası olarak paylaş",
      }),
    );

    expect(mockRouter.push).toHaveBeenCalledWith('/settings/export-data');
  });

  it('giriş yapılan e-posta adresini gösterir', async () => {
    await renderWithProviders(<SettingsScreen />);
    expect(screen.getByText('ali@ornek.com')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Senkron durumu, Kayıtlar güncel' })).toBeTruthy();
  });

  it('çıkıştan önce onay ister; onaylanınca çıkış yapar', async () => {
    const view = account();
    mockUseAccount.mockReturnValue(view);
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await renderWithProviders(<SettingsScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Çıkış yap' }));

    expect(alert).toHaveBeenCalledWith('Çıkış yapılsın mı?', expect.any(String), expect.any(Array));
    expect(view.signOut).not.toHaveBeenCalled();
    const buttons = alert.mock.calls[0]?.[2] ?? [];
    buttons.find((b) => b.style === 'destructive')?.onPress?.();
    expect(view.signOut).toHaveBeenCalledTimes(1);
    alert.mockRestore();
  });

  it('çıkış başarısızsa uyarı gösterir; adres yoksa göstermez', async () => {
    mockUseAccount.mockReturnValue(account({ failed: true, email: null }));
    await renderWithProviders(<SettingsScreen />);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Çıkış yapılamadı. İnternet bağlantını kontrol edip tekrar dene.',
    );
    expect(screen.queryByText('Giriş yapılan e-posta')).toBeNull();
  });

  it('"Hesabı sil" onay ekranına gider', async () => {
    await renderWithProviders(<SettingsScreen />);

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'Hesabı sil, Hesabın ve bütün verilerin kalıcı olarak silinir',
      }),
    );

    expect(mockRouter.push).toHaveBeenCalledWith('/settings/delete-account');
  });
});
