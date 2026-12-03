import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { ManualLocationInput } from './ManualLocationInput';

describe('ManualLocationInput', () => {
  it('enlem ve boylamı ayrı ayrı dışarı verir', async () => {
    const onChangeLatitude = jest.fn();
    const onChangeLongitude = jest.fn();
    await renderWithProviders(
      <ManualLocationInput
        latitude=""
        longitude=""
        onChangeLatitude={onChangeLatitude}
        onChangeLongitude={onChangeLongitude}
      />,
    );

    await fireEvent.changeText(screen.getByLabelText('Enlem'), '39,93');
    await fireEvent.changeText(screen.getByLabelText('Boylam'), '32,85');

    expect(onChangeLatitude).toHaveBeenCalledWith('39,93');
    expect(onChangeLongitude).toHaveBeenCalledWith('32,85');
    expect(screen.getByText('Ör. 39,9334')).toBeOnTheScreen();
  });

  it('alan hatalarını gösterir', async () => {
    await renderWithProviders(
      <ManualLocationInput
        latitude="abc"
        longitude=""
        onChangeLatitude={jest.fn()}
        onChangeLongitude={jest.fn()}
        latitudeError="Sayı olarak yaz"
        longitudeError="Bu alanı da doldur."
      />,
    );

    const alerts = screen.getAllByRole('alert');
    expect(alerts.map((a) => a.props.children)).toEqual(['Sayı olarak yaz', 'Bu alanı da doldur.']);
  });
});
