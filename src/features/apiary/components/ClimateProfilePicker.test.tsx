import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { ClimateProfilePicker } from './ClimateProfilePicker';

const options = [
  { code: 'ic_anadolu', label: 'İç Anadolu' },
  { code: 'ege', label: 'Ege' },
];

describe('ClimateProfilePicker', () => {
  it('seçili bölgeyi gösterir; panelden başka bölge seçilir', async () => {
    const onChange = jest.fn();
    await renderWithProviders(
      <ClimateProfilePicker options={options} value="ege" onChange={onChange} />,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Ege' }));
    await fireEvent.press(screen.getByRole('button', { name: 'İç Anadolu' }));

    expect(onChange).toHaveBeenCalledWith('ic_anadolu');
  });

  it('seçim kaldırılabilir', async () => {
    const onChange = jest.fn();
    await renderWithProviders(
      <ClimateProfilePicker options={options} value="ege" onChange={onChange} />,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Ege' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Seçme' }));

    expect(onChange).toHaveBeenCalledWith(null);
  });

  it('liste henüz yoksa kapalıdır ve nedenini söyler', async () => {
    await renderWithProviders(
      <ClimateProfilePicker options={[]} value={null} onChange={jest.fn()} />,
    );

    expect(screen.getByRole('button', { name: 'Seçilmedi' })).toBeDisabled();
    expect(screen.getByText(/internet bağlantısı olunca/)).toBeOnTheScreen();
  });

  it('listede olmayan kayıtlı kodu kaybetmeden gösterir', async () => {
    await renderWithProviders(
      <ClimateProfilePicker options={options} value="karadeniz" onChange={jest.fn()} />,
    );
    expect(screen.getByRole('button', { name: 'karadeniz' })).toBeOnTheScreen();
  });
});
