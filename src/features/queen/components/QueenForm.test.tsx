import { createQueenFormView } from '@/test-utils/queen-mock';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { QueenForm, type QueenFormProps } from './QueenForm';

const props = (overrides: Partial<QueenFormProps> = {}): QueenFormProps => {
  const view = createQueenFormView();
  return {
    ...view,
    hasCurrent: false,
    thisYearColor: 'white',
    onSubmit: jest.fn(),
    onCancel: jest.fn(),
    ...overrides,
  };
};

describe('QueenForm', () => {
  it('alanları ve bu yılın rengini ipucu olarak gösterir; değişiklikleri iletir', async () => {
    const p = props();
    await renderWithProviders(<QueenForm {...p} />);

    expect(
      screen.getByText('Bilmiyorsan boş bırak. Bu yıl doğanların rengi: beyaz.'),
    ).toBeOnTheScreen();
    expect(screen.queryByText('Önceki kraliçeye ne oldu?')).toBeNull();

    await fireEvent.changeText(screen.getByLabelText('Doğum yılı'), '2025');
    expect(p.setBirthYear).toHaveBeenCalledWith('2025');
    await fireEvent.press(screen.getByRole('radio', { name: 'İşaretli' }));
    expect(p.setMarked).toHaveBeenCalledWith(true);
    await fireEvent.press(screen.getByRole('radio', { name: 'Oğul' }));
    expect(p.setOrigin).toHaveBeenCalledWith('swarm');
    await fireEvent.changeText(screen.getByLabelText('Kovana verildiği gün'), '01.06.2026');
    expect(p.setIntroducedOn).toHaveBeenCalledWith('01.06.2026');
    await fireEvent.changeText(screen.getByLabelText('Not (isteğe bağlı)'), 'sakin');
    expect(p.setNotes).toHaveBeenCalledWith('sakin');

    await fireEvent.press(screen.getByRole('button', { name: 'Kraliçeyi kaydet' }));
    expect(p.onSubmit).toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Vazgeç' }));
    expect(p.onCancel).toHaveBeenCalled();
  });

  it('kovanda kraliçe varsa önceki kraliçeye ne olduğunu sorar', async () => {
    const p = props({ hasCurrent: true });
    await renderWithProviders(<QueenForm {...p} />);

    expect(screen.getByRole('radio', { name: 'Değiştirildi' })).toBeChecked();
    await fireEvent.press(screen.getByRole('radio', { name: 'Öldü' }));
    expect(p.setPreviousEndReason).toHaveBeenCalledWith('died');
  });

  it('hata türlerini Türkçe mesajla gösterir', async () => {
    await renderWithProviders(
      <QueenForm
        {...props({
          errors: { birthYear: 'future', introducedOn: 'before_current', notes: 'too_long' },
          failed: true,
        })}
      />,
    );
    expect(screen.getByText('Doğum yılı gelecekte olamaz.')).toBeOnTheScreen();
    expect(screen.getByText('Şu anki kraliçenin verildiği günden önce olamaz.')).toBeOnTheScreen();
    expect(screen.getByText('Not çok uzun.')).toBeOnTheScreen();
    expect(screen.getByText('Kaydedilemedi. Tekrar dene.')).toBeOnTheScreen();
  });

  it('kovan yüklenmeden kaydet düğmesi kapalıdır', async () => {
    await renderWithProviders(<QueenForm {...props({ ready: false })} />);
    expect(screen.getByRole('button', { name: 'Kraliçeyi kaydet' })).toBeDisabled();
  });
});
