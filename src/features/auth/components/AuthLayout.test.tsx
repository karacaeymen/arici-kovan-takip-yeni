import { Text } from 'react-native';

import { renderWithProviders, screen } from '@/test-utils/render';

import { AuthLayout } from './AuthLayout';

describe('AuthLayout', () => {
  it('logoyu, başlığı, açıklamayı, içeriği ve alt kısmı gösterir', async () => {
    await renderWithProviders(
      <AuthLayout
        title="Kodu gir"
        subtitle="Açıklama"
        meta={<Text>adres</Text>}
        footer={<Text>alt</Text>}
      >
        <Text>form</Text>
      </AuthLayout>,
    );

    expect(screen.getByText('Arıcı Kovan Takip')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Kodu gir' })).toBeOnTheScreen();
    for (const text of ['Açıklama', 'adres', 'form', 'alt']) {
      expect(screen.getByText(text)).toBeOnTheScreen();
    }
  });
});
