import { AuthRequestError } from '@/data/api/auth.client';
import { createAuthServiceMock, TEST_EMAIL } from '@/test-utils/auth-mock';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { LoginScreen } from './LoginScreen';

const mockAuth = createAuthServiceMock();
jest.mock('@/services/auth', () =>
  jest.requireActual('@/test-utils/auth-mock').authModuleMock(() => mockAuth.service),
);
const mockRouter = { push: jest.fn(), back: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));

describe('LoginScreen', () => {
  beforeEach(() => jest.clearAllMocks());

  const typeEmail = (text: string) =>
    fireEvent.changeText(screen.getByLabelText('E-posta adresi'), text);

  it('adres yazılmadan "Kod gönder" basılamaz', async () => {
    await renderWithProviders(<LoginScreen />);

    expect(screen.getByRole('header', { name: 'E-postayla giriş' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Kod gönder' })).toBeDisabled();
    await typeEmail('   ');
    expect(screen.getByRole('button', { name: 'Kod gönder' })).toBeDisabled();
  });

  it('kodu gönderir ve adresle doğrulama ekranına geçer', async () => {
    await renderWithProviders(<LoginScreen />);

    await typeEmail('Ali@Ornek.com');
    await fireEvent.press(screen.getByRole('button', { name: 'Kod gönder' }));

    expect(mockAuth.service.requestCode).toHaveBeenCalledWith('Ali@Ornek.com');
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/otp-verify',
      params: { email: TEST_EMAIL },
    });
  });

  it('hata olursa anlaşılır mesaj gösterir ve ekranda kalır', async () => {
    mockAuth.service.requestCode.mockRejectedValueOnce(new AuthRequestError('network', 'x'));
    await renderWithProviders(<LoginScreen />);

    await typeEmail('ali@ornek.com');
    await fireEvent.press(screen.getByRole('button', { name: 'Kod gönder' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'İnternet bağlantısı yok. Bağlanınca tekrar dene.',
    );
    expect(mockRouter.push).not.toHaveBeenCalled();
  });
});
