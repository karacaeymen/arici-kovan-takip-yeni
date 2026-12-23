import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { HomeScreen } from './HomeScreen';

const mockRouter = { push: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));

describe('HomeScreen', () => {
  it('uygulama adını gösterir', async () => {
    await renderWithProviders(<HomeScreen />);
    expect(screen.getByText('Arıcı Kovan Takip')).toBeOnTheScreen();
  });

  it('"QR okut" tarayıcıyı açar', async () => {
    await renderWithProviders(<HomeScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'QR okut' }));
    expect(mockRouter.push).toHaveBeenCalledWith('/scanner');
  });
});
