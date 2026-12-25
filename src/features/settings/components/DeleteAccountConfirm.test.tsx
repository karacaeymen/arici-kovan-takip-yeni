import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { DeleteAccountConfirm, matchesConfirmWord } from './DeleteAccountConfirm';

const FIELD = 'Onaylamak için SİL yaz';
const SUBMIT = 'Hesabımı kalıcı olarak sil';

function setup(overrides: Partial<Parameters<typeof DeleteAccountConfirm>[0]> = {}) {
  const props = { onConfirm: jest.fn(), onCancel: jest.fn(), deleting: false, ...overrides };
  return { props, view: renderWithProviders(<DeleteAccountConfirm {...props} />) };
}

describe('matchesConfirmWord', () => {
  it.each(['SİL', 'sil', ' Sil ', 'SIL', 'sıl', 'sİl'])('"%s" onay sayılır', (input) => {
    expect(matchesConfirmWord(input, 'SİL')).toBe(true);
  });

  it.each(['', '   ', 'SI', 'SİLL', 'evet'])('"%s" onay sayılmaz', (input) => {
    expect(matchesConfirmWord(input, 'SİL')).toBe(false);
  });
});

describe('DeleteAccountConfirm', () => {
  it('onay sözcüğü yazılmadan silme düğmesi basılamaz', async () => {
    const { props, view } = setup();
    await view;
    const submit = screen.getByRole('button', { name: SUBMIT });
    expect(submit).toBeDisabled();

    await fireEvent.changeText(screen.getByLabelText(FIELD), 'SİLME');
    expect(submit).toBeDisabled();

    await fireEvent.changeText(screen.getByLabelText(FIELD), 'sil');
    expect(submit).toBeEnabled();
    await fireEvent.press(submit);
    expect(props.onConfirm).toHaveBeenCalledTimes(1);
  });

  it('internet gerektiğini söyler; vazgeçilebilir', async () => {
    const { props, view } = setup();
    await view;
    expect(screen.getByText('Silmek için internet bağlantısı gerekir.')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Vazgeç' }));
    expect(props.onCancel).toHaveBeenCalledTimes(1);
  });

  it('silme sürerken alan ve düğmeler kilitlenir, ilerleme yazısı görünür', async () => {
    const { view } = setup({ deleting: true, error: 'eski hata' });
    await view;

    expect(screen.getByRole('button', { name: SUBMIT })).toBeBusy();
    expect(screen.getByRole('button', { name: SUBMIT })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Vazgeç' })).toBeDisabled();
    expect(screen.getByLabelText(FIELD)).toHaveProp('editable', false);
    expect(screen.getByText('Hesabın siliniyor, bitene kadar bekle…')).toBeOnTheScreen();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('hatayı uyarı olarak gösterir', async () => {
    const { view } = setup({ error: 'Hesap silinemedi. Biraz sonra tekrar dene.' });
    await view;
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Hesap silinemedi. Biraz sonra tekrar dene.',
    );
  });
});
