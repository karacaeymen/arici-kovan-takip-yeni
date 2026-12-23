import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { TreatmentProductPicker, type TreatmentProductPickerProps } from './TreatmentProductPicker';

const OPTIONS = [
  { code: 'rulamit_va', name: 'Rulamit-Va', withdrawalDays: 30 },
  { code: 'varroset', name: 'Varroset', withdrawalDays: null },
];

const props = (
  overrides: Partial<TreatmentProductPickerProps> = {},
): TreatmentProductPickerProps => ({
  options: OPTIONS,
  productCode: '',
  productName: null,
  error: null,
  onSelect: jest.fn(),
  onTextChange: jest.fn(),
  ...overrides,
});

describe('TreatmentProductPicker', () => {
  it('listeden seçilen ürünü iletir; arınma süresini gösterir', async () => {
    const p = props();
    await renderWithProviders(<TreatmentProductPicker {...p} />);

    await fireEvent.press(screen.getByRole('button', { name: 'İlaç seç' }));
    expect(screen.getByText('Arınma: 30 gün')).toBeOnTheScreen();
    expect(screen.getByText('Arınma süresi listede yok')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Rulamit-Va, Arınma: 30 gün' }));
    expect(p.onSelect).toHaveBeenCalledWith(OPTIONS[0]);
  });

  it('listede yoksa ad elle yazılır', async () => {
    const p = props();
    const { rerender } = await renderWithProviders(<TreatmentProductPicker {...p} />);

    await fireEvent.press(screen.getByRole('button', { name: 'İlaç seç' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Listede yok, adını yaz' }));
    expect(p.onTextChange).toHaveBeenCalledWith('');
    await rerender(<TreatmentProductPicker {...p} />);
    await fireEvent.changeText(screen.getByLabelText('İlacın adı'), 'Oksalik asit');
    expect(p.onTextChange).toHaveBeenCalledWith('Oksalik asit');
    expect(screen.getByRole('button', { name: 'Listeden seç' })).toBeOnTheScreen();
  });

  it('liste inmediyse yazı alanını ve nedenini gösterir; hatayı yazar', async () => {
    await renderWithProviders(
      <TreatmentProductPicker {...props({ options: [], error: 'required' })} />,
    );
    expect(screen.getByLabelText('İlacın adı')).toBeOnTheScreen();
    expect(screen.getByText('İlacı seç ya da adını yaz.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Listeden seç' })).toBeNull();
  });
});
