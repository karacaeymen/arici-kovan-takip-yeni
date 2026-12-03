import { createApiaryFormView } from '@/test-utils/apiary-mock';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { ApiaryForm } from './ApiaryForm';

function render(overrides: Parameters<typeof createApiaryFormView>[0] = {}) {
  const form = createApiaryFormView(overrides);
  const onSubmit = jest.fn();
  return {
    form,
    onSubmit,
    view: renderWithProviders(
      <ApiaryForm {...form} climateOptions={[]} submitLabel="Arılığı kaydet" onSubmit={onSubmit} />,
    ),
  };
}

describe('ApiaryForm', () => {
  it('ad ve notu dışarı verir, kaydet düğmesine basılınca gönderir', async () => {
    const { form, onSubmit, view } = render();
    await view;

    await fireEvent.changeText(screen.getByLabelText('Arılık adı'), 'Yayla');
    await fireEvent.changeText(screen.getByLabelText('Notlar'), 'Kuzey');
    await fireEvent.press(screen.getByRole('button', { name: 'Arılığı kaydet' }));

    expect(form.setName).toHaveBeenCalledWith('Yayla');
    expect(form.setNotes).toHaveBeenCalledWith('Kuzey');
    expect(onSubmit).toHaveBeenCalled();
  });

  it('alan hatalarını ve beklenmedik hatayı gösterir', async () => {
    await render({ errors: { name: 'required', notes: 'too_long' }, failed: true }).view;

    expect(screen.getByText('Bir ad yaz.')).toBeOnTheScreen();
    expect(screen.getByText('Notlar en fazla 2000 karakter olabilir.')).toBeOnTheScreen();
    expect(screen.getByText('Kaydedilemedi. Tekrar dene.')).toBeOnTheScreen();
  });

  it('hazır değilken kaydet kapalıdır', async () => {
    await render({ ready: false }).view;
    expect(screen.getByRole('button', { name: 'Arılığı kaydet' })).toBeDisabled();
  });
});
