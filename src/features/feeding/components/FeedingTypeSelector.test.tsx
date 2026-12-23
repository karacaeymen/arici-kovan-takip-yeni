import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { FeedingTypeSelector } from './FeedingTypeSelector';

describe('FeedingTypeSelector', () => {
  it('beş besini Türkçe adlarıyla gösterir ve seçimi iletir', async () => {
    const onChange = jest.fn();
    await renderWithProviders(
      <FeedingTypeSelector value="sugar_syrup" error={null} onChange={onChange} />,
    );
    for (const name of ['Şeker şurubu', 'Kek (fondan)', 'Polen keki', 'Bal', 'Diğer']) {
      expect(screen.getByRole('radio', { name })).toBeOnTheScreen();
    }
    expect(screen.getByRole('radio', { name: 'Şeker şurubu' })).toBeChecked();
    await fireEvent.press(screen.getByRole('radio', { name: 'Kek (fondan)' }));
    expect(onChange).toHaveBeenCalledWith('fondant');
  });

  it('seçili besine yeniden basmak seçimi kaldırmaz; hata yazılır', async () => {
    const onChange = jest.fn();
    await renderWithProviders(
      <FeedingTypeSelector value="honey" error="required" onChange={onChange} />,
    );
    await fireEvent.press(screen.getByRole('radio', { name: 'Bal' }));
    expect(onChange).toHaveBeenCalledWith('honey');
    expect(onChange).not.toHaveBeenCalledWith(null);
    expect(screen.getByText('Ne verildiğini seç.')).toBeOnTheScreen();
  });
});
