import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { FeedbackButton } from './FeedbackButton';

describe('FeedbackButton', () => {
  it('varsayılan metinle görünür, basılınca onPress çağırır; dokunma alanı en az 56', async () => {
    const onPress = jest.fn();
    await renderWithProviders(<FeedbackButton onPress={onPress} />);

    const button = screen.getByRole('button', { name: 'Bu öneri bölgemde farklı' });
    await fireEvent.press(button);

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(button).toHaveStyle({ minHeight: 56, minWidth: 56 });
  });

  it('verilen metni kullanır; devre dışıyken basılamaz', async () => {
    const onPress = jest.fn();
    await renderWithProviders(
      <FeedbackButton label="Bu bilgi bölgemde farklı" onPress={onPress} disabled />,
    );

    const button = screen.getByRole('button', { name: 'Bu bilgi bölgemde farklı' });
    await fireEvent.press(button);

    expect(button).toBeDisabled();
    expect(onPress).not.toHaveBeenCalled();
  });
});
