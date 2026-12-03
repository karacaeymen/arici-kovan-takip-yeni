import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { LocationConsentModal } from './LocationConsentModal';

function setup(canAskAgain = true) {
  const handlers = {
    onAllow: jest.fn(),
    onOpenSettings: jest.fn(),
    onManual: jest.fn(),
    onClose: jest.fn(),
  };
  return {
    handlers,
    render: () =>
      renderWithProviders(<LocationConsentModal visible canAskAgain={canAskAgain} {...handlers} />),
  };
}

describe('LocationConsentModal', () => {
  it('konumun neden istendiğini, ne zaman alındığını ve nerede saklandığını anlatır', async () => {
    await setup().render();
    expect(screen.getByText(/hava durumunu/)).toBeOnTheScreen();
    expect(screen.getByText(/arka planda izlenmez/)).toBeOnTheScreen();
    expect(screen.getByText(/hesabında saklanır/)).toBeOnTheScreen();
  });

  it('kabul edilirse onAllow, elle giriş seçilirse onManual çağrılır', async () => {
    const { handlers, render } = setup();
    await render();

    await fireEvent.press(screen.getByRole('button', { name: 'Konumumu kullan' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Elle gireceğim' }));

    expect(handlers.onAllow).toHaveBeenCalledTimes(1);
    expect(handlers.onManual).toHaveBeenCalledTimes(1);
    expect(handlers.onOpenSettings).not.toHaveBeenCalled();
  });

  it('izin kalıcı kapatıldıysa ayarlara yönlendirir', async () => {
    const { handlers, render } = setup(false);
    await render();

    expect(screen.getByText(/daha önce kapatılmış/)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Konumumu kullan' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Ayarlardan izin ver' }));

    expect(handlers.onOpenSettings).toHaveBeenCalledTimes(1);
  });
});
