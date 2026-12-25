import { renderWithProviders, screen } from '@/test-utils/render';

import { ExportStatusMessage } from './ExportStatusMessage';

describe('ExportStatusMessage', () => {
  it('süzgece uyan kayıt sayısını önizler', async () => {
    await renderWithProviders(<ExportStatusMessage status="idle" count={14} result={null} />);
    expect(screen.getByText('14 kayıt dışa aktarılacak')).toBeOnTheScreen();
  });

  it('kayıt yoksa ya da servis boş dediyse "Bu süzgeçte kayıt yok" der', async () => {
    const { rerender } = await renderWithProviders(
      <ExportStatusMessage status="idle" count={0} result={null} />,
    );
    expect(screen.getByText('Bu süzgeçte kayıt yok')).toBeOnTheScreen();

    await rerender(<ExportStatusMessage status="empty" count={3} result={null} />);
    expect(screen.getByText('Bu süzgeçte kayıt yok')).toBeOnTheScreen();
  });

  it('hazırlanırken, bitince ve hatada ilgili satırı gösterir', async () => {
    const { rerender } = await renderWithProviders(
      <ExportStatusMessage status="exporting" count={3} result={null} />,
    );
    expect(screen.getByText('Dosya hazırlanıyor…')).toBeOnTheScreen();

    await rerender(
      <ExportStatusMessage
        status="done"
        count={3}
        result={{ fileName: 'kovanlar-2026-12-25.csv', rowCount: 3 }}
      />,
    );
    expect(
      screen.getByText('3 kayıt kovanlar-2026-12-25.csv dosyasına yazıldı.'),
    ).toBeOnTheScreen();

    await rerender(<ExportStatusMessage status="failed" count={3} result={null} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Dosya oluşturulamadı. Tekrar dene.');
  });

  it('sayı bilinmiyorsa bir şey göstermez', async () => {
    await renderWithProviders(<ExportStatusMessage status="idle" count={null} result={null} />);
    expect(screen.queryByText(/kayıt/)).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
