import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { TextField } from './TextField';

describe('TextField', () => {
  it('yazılanı dışarı verir ve açıklamayı gösterir', async () => {
    const onChangeText = jest.fn();
    await renderWithProviders(
      <TextField
        label="Enlem"
        value=""
        onChangeText={onChangeText}
        hint="Ör. 39,9334"
        keyboardType="decimal-pad"
      />,
    );

    await fireEvent.changeText(screen.getByLabelText('Enlem'), '39,9');

    expect(onChangeText).toHaveBeenCalledWith('39,9');
    expect(screen.getByText('Ör. 39,9334')).toBeOnTheScreen();
    expect(screen.getByLabelText('Enlem')).toHaveProp('keyboardType', 'decimal-pad');
  });

  it('hata varken açıklama yerine hatayı gösterir', async () => {
    await renderWithProviders(
      <TextField label="Enlem" value="x" onChangeText={jest.fn()} hint="Ör." error="Geçersiz" />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Geçersiz');
    expect(screen.queryByText('Ör.')).toBeNull();
  });

  it('düzenlenemezken yazı alanı kilitlidir', async () => {
    await renderWithProviders(
      <TextField label="Ad" value="Yayla" onChangeText={jest.fn()} editable={false} />,
    );
    expect(screen.getByLabelText('Ad')).toHaveProp('editable', false);
  });

  it('sağdaki ikon düğmesine basılır ve etkinliği bildirilir', async () => {
    const onPress = jest.fn();
    await renderWithProviders(
      <TextField
        label="Notlar"
        value=""
        onChangeText={jest.fn()}
        action={{ icon: 'microphone', label: 'Sesle yaz', onPress, active: true }}
      />,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Sesle yaz' }));
    expect(onPress).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Sesle yaz' })).toBeSelected();
  });
});
