import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { FeedbackModal, type FeedbackModalProps } from './FeedbackModal';

async function renderModal(props: Partial<FeedbackModalProps> = {}) {
  const handlers = { onSubmit: jest.fn(), onClose: jest.fn() };
  await renderWithProviders(
    <FeedbackModal
      visible
      commentMaxLength={500}
      submitting={false}
      result={null}
      failed={false}
      {...handlers}
      {...props}
    />,
  );
  return handlers;
}

describe('FeedbackModal', () => {
  it('dört nedeni gösterir; neden seçilmeden gönderilemez; seçilen neden ve not iletilir', async () => {
    const { onSubmit } = await renderModal({ subject: 'İlkbahar ilk kovan kontrolü' });

    expect(screen.getByRole('header', { name: 'Bölgende farklı mı?' })).toBeOnTheScreen();
    expect(screen.getByText('Öneri: İlkbahar ilk kovan kontrolü')).toBeOnTheScreen();
    for (const name of ['Çok erken', 'Çok geç', 'Bölgeme uymuyor', 'Diğer']) {
      expect(screen.getByRole('radio', { name })).toBeOnTheScreen();
    }
    const send = screen.getByRole('button', { name: 'Gönder' });
    expect(send).toBeDisabled();

    await fireEvent.press(screen.getByRole('radio', { name: 'Çok geç' }));
    await fireEvent.changeText(screen.getByLabelText('Not'), 'Bizde mayısta yapılır');
    expect(send).toBeEnabled();
    await fireEvent.press(send);

    expect(onSubmit).toHaveBeenCalledWith({ reason: 'too_late', comment: 'Bizde mayısta yapılır' });
  });

  it('not uzunluğunu sınırlar; sınıra yaklaşınca kalan karakteri söyler', async () => {
    await renderModal();

    const input = screen.getByLabelText('Not');
    expect(input).toHaveProp('maxLength', 500);
    expect(screen.getByText('İsteğe bağlı, en fazla 500 karakter')).toBeOnTheScreen();

    await fireEvent.changeText(input, 'a'.repeat(460));
    expect(screen.getByText('40 karakter kaldı')).toBeOnTheScreen();
  });

  it('gönderim sürerken alanlar kilitli, "Vazgeç" açık; hata olursa söyler', async () => {
    const { onClose } = await renderModal({ submitting: true, failed: true });

    expect(screen.getByRole('button', { name: 'Gönder' })).toBeBusy();
    expect(screen.getByRole('radio', { name: 'Diğer' })).toBeDisabled();
    expect(screen.getByLabelText('Not')).toHaveProp('editable', false);
    expect(screen.getByText('Geri bildirim kaydedilemedi. Tekrar dene.')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Vazgeç' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('kuyruğa alınınca internet gelince gönderileceğini söyler; "Tamam" kapatır', async () => {
    const { onClose } = await renderModal({ result: 'queued' });

    expect(screen.getByText('Teşekkürler. İnternet gelince gönderilecek.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Gönder' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Tamam' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('gönderilince teşekkür eder', async () => {
    await renderModal({ result: 'sent' });

    expect(screen.getByText('Teşekkürler, geri bildirimin bize ulaştı.')).toBeOnTheScreen();
  });

  it('kapalıyken hiçbir şey göstermez', async () => {
    await renderModal({ visible: false });

    expect(screen.queryByText('Bölgende farklı mı?')).toBeNull();
  });
});
