import { renderWithProviders, screen } from '@/test-utils/render';

import { AppLogo } from './AppLogo';

describe('AppLogo', () => {
  it('uygulamanın adını gösterir', async () => {
    await renderWithProviders(<AppLogo />);
    expect(screen.getByText('Arıcı Kovan Takip')).toBeOnTheScreen();
  });
});
