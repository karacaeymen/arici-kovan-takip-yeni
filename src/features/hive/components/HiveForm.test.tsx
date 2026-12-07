import { createDictationView } from '@/test-utils/dictation-mock';
import { createHiveFormView } from '@/test-utils/hive-mock';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { HiveForm } from './HiveForm';

function render(overrides: Parameters<typeof createHiveFormView>[0] = {}, apiaryName = 'Yayla') {
  const form = createHiveFormView(overrides);
  const onSubmit = jest.fn();
  return {
    form,
    onSubmit,
    view: renderWithProviders(
      <HiveForm
        {...form}
        apiaryName={apiaryName}
        submitLabel="Kovanı kaydet"
        onSubmit={onSubmit}
      />,
    ),
  };
}

describe('HiveForm', () => {
  it('arılığı söyler; alanları dışarı verir ve kaydeder', async () => {
    const { form, onSubmit, view } = render();
    await view;

    expect(screen.getByText('Yayla arılığına eklenecek')).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText('Kovan numarası'), '12');
    await fireEvent.changeText(screen.getByLabelText('Kovan adı'), 'Ana kovan');
    await fireEvent.changeText(screen.getByLabelText('Notlar'), 'Sakin');
    await fireEvent.press(screen.getByRole('button', { name: 'Kovanı kaydet' }));

    expect(form.setNumber).toHaveBeenCalledWith('12');
    expect(form.setName).toHaveBeenCalledWith('Ana kovan');
    expect(form.setNotes).toHaveBeenCalledWith('Sakin');
    expect(onSubmit).toHaveBeenCalled();
  });

  it('alan hatalarını ve beklenmedik hatayı gösterir', async () => {
    await render({
      errors: { number: 'taken', name: 'too_long', notes: 'too_long' },
      failed: true,
    }).view;

    expect(
      screen.getByText('Bu numara işletmende başka bir kovanda kullanılıyor.'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Ad en fazla 50 karakter olabilir.')).toBeOnTheScreen();
    expect(screen.getByText('Notlar en fazla 2000 karakter olabilir.')).toBeOnTheScreen();
    expect(screen.getByText('Kaydedilemedi. Tekrar dene.')).toBeOnTheScreen();
  });

  it('hazır değilken kaydet kapalıdır', async () => {
    await render({ ready: false }).view;
    expect(screen.getByRole('button', { name: 'Kovanı kaydet' })).toBeDisabled();
  });

  it('sesle yazma varsa not alanında mikrofon gösterir', async () => {
    const dictation = createDictationView({ available: true });
    await render({ dictation }).view;

    await fireEvent.press(screen.getByRole('button', { name: 'Sesle yaz' }));
    expect(dictation.toggle).toHaveBeenCalled();
  });

  it('sesle yazma yoksa mikrofon göstermez', async () => {
    await render().view;
    expect(screen.queryByRole('button', { name: 'Sesle yaz' })).toBeNull();
  });
});
