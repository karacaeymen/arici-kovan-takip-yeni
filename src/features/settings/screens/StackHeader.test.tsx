import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { stackScreenOptions } from './StackHeader';

const mockRouter = { back: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));

describe('stackScreenOptions', () => {
  it('geri gidilebiliyorsa geri düğmesi gösterir ve basınca geri döner', async () => {
    await renderWithProviders(<>{stackScreenOptions.headerLeft({ canGoBack: true })}</>);

    await fireEvent.press(screen.getByRole('button', { name: 'Geri' }));

    expect(mockRouter.back).toHaveBeenCalledTimes(1);
  });

  it('geri gidilemiyorsa düğme yoktur', async () => {
    await renderWithProviders(<>{stackScreenOptions.headerLeft({ canGoBack: false })}</>);
    expect(screen.queryByRole('button')).toBeNull();
  });
});
