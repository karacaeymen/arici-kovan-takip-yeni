import { Alert } from 'react-native';

import { fireEvent, renderWithProviders, screen, waitFor } from '@/test-utils/render';
import { createSyncStatusView } from '@/test-utils/sync-status-mock';

import { type DeleteAccountView, useDeleteAccount } from '../hooks/useDeleteAccount';
import { useSyncStatus } from '../hooks/useSyncStatus';

import { DeleteAccountScreen, deleteAccountTitle } from './DeleteAccountScreen';

jest.mock('../hooks/useSyncStatus', () => ({ useSyncStatus: jest.fn() }));
jest.mock('../hooks/useDeleteAccount', () => ({ useDeleteAccount: jest.fn() }));
const mockRouter = { back: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));

const mockUseSyncStatus = jest.mocked(useSyncStatus);
const mockUseDeleteAccount = jest.mocked(useDeleteAccount);

const FIELD = 'Onaylamak için SİL yaz';
const SUBMIT = 'Hesabımı kalıcı olarak sil';

function deletion(overrides: Partial<DeleteAccountView> = {}): DeleteAccountView {
  return {
    deleting: false,
    error: null,
    deleteAccount: jest.fn(async () => true),
    ...overrides,
  };
}

describe('DeleteAccountScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseSyncStatus.mockReturnValue(createSyncStatusView());
    mockUseDeleteAccount.mockReturnValue(deletion());
  });

  it('neyin silineceğini ve geri alınamayacağını anlatır', async () => {
    await renderWithProviders(<DeleteAccountScreen />);

    expect(deleteAccountTitle()).toBe('Hesabı sil');
    expect(
      screen.getByRole('header', { name: 'Hesabın ve bütün verilerin silinecek' }),
    ).toBeOnTheScreen();
    expect(screen.getByText(/hem sunucudan hem bu telefondan/)).toBeOnTheScreen();
    expect(screen.getByText('Kovanların ve kraliçe kayıtları')).toBeOnTheScreen();
    expect(screen.getByText(/geri alınamaz/)).toBeOnTheScreen();
    expect(screen.queryByText(/gönderilmemiş/)).toBeNull();
  });

  it('gönderilmemiş kayıt varsa kaybolacağını söyler', async () => {
    mockUseSyncStatus.mockReturnValue(createSyncStatusView({ pendingCount: 3 }));
    await renderWithProviders(<DeleteAccountScreen />);

    expect(
      screen.getByText(
        'Telefonda henüz gönderilmemiş 3 kayıt var. Hesabını silersen bunlar da kaybolur.',
      ),
    ).toBeOnTheScreen();
  });

  it('onay sözcüğü yazılınca hesabı siler ve silindiğini bildirir', async () => {
    const view = deletion();
    mockUseDeleteAccount.mockReturnValue(view);
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await renderWithProviders(<DeleteAccountScreen />);

    await fireEvent.press(screen.getByRole('button', { name: SUBMIT }));
    expect(view.deleteAccount).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByLabelText(FIELD), 'SİL');
    await fireEvent.press(screen.getByRole('button', { name: SUBMIT }));

    expect(view.deleteAccount).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(alert).toHaveBeenCalledWith('Hesabın silindi', expect.any(String)));
    alert.mockRestore();
  });

  it('silme başarısızsa silindi demez', async () => {
    const view = deletion({ deleteAccount: jest.fn(async () => false) });
    mockUseDeleteAccount.mockReturnValue(view);
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await renderWithProviders(<DeleteAccountScreen />);

    await fireEvent.changeText(screen.getByLabelText(FIELD), 'sil');
    await fireEvent.press(screen.getByRole('button', { name: SUBMIT }));

    expect(view.deleteAccount).toHaveBeenCalledTimes(1);
    expect(alert).not.toHaveBeenCalled();
    alert.mockRestore();
  });

  it.each([
    ['offline', 'İnternet bağlantısı yok. Hesabını silmek için internete bağlanıp tekrar dene.'],
    ['session', 'Oturumun doğrulanamadı. Çıkış yapıp yeniden giriş yaptıktan sonra tekrar dene.'],
    ['failed', 'Hesap silinemedi. Biraz sonra tekrar dene.'],
  ] as const)('%s hatasının mesajını gösterir', async (error, message) => {
    mockUseDeleteAccount.mockReturnValue(deletion({ error }));
    await renderWithProviders(<DeleteAccountScreen />);
    expect(screen.getByRole('alert')).toHaveTextContent(message);
  });

  it('silme sürerken düğme meşguldür', async () => {
    mockUseDeleteAccount.mockReturnValue(deletion({ deleting: true }));
    await renderWithProviders(<DeleteAccountScreen />);
    expect(screen.getByRole('button', { name: SUBMIT })).toBeBusy();
    expect(screen.getByRole('button', { name: 'Vazgeç' })).toBeDisabled();
  });

  it('"Vazgeç" ayarlara geri döner', async () => {
    await renderWithProviders(<DeleteAccountScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Vazgeç' }));
    expect(mockRouter.back).toHaveBeenCalledTimes(1);
  });
});
