import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { FloatingButton } from './FloatingButton';

describe('FloatingButton', () => {
  it('etiketiyle bir düğmedir ve basınca çalışır', async () => {
    const onPress = jest.fn();
    await renderWithProviders(<FloatingButton label="Arılık ekle" icon="plus" onPress={onPress} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Arılık ekle' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
