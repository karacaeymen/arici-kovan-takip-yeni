import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { ResendCodeButton } from './ResendCodeButton';

describe('ResendCodeButton', () => {
  it('bekleme süresince geri sayım yazar ve basılamaz', async () => {
    const onPress = jest.fn();
    await renderWithProviders(<ResendCodeButton secondsLeft={42} onPress={onPress} />);

    const button = screen.getByRole('button', { name: '42 sn sonra tekrar gönderebilirsin' });
    expect(button).toBeDisabled();
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('süre bitince "Kodu tekrar gönder" düğmesi çıkar', async () => {
    const onPress = jest.fn();
    await renderWithProviders(<ResendCodeButton secondsLeft={0} onPress={onPress} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Kodu tekrar gönder' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
