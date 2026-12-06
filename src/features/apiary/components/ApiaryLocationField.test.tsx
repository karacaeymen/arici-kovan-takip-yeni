import { createApiaryFormView } from '@/test-utils/apiary-mock';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { ApiaryLocationField, type ApiaryLocationFieldProps } from './ApiaryLocationField';

function render(overrides: Partial<ApiaryLocationFieldProps> = {}) {
  const props = { ...createApiaryFormView().location, ...overrides };
  return { props, view: renderWithProviders(<ApiaryLocationField {...props} />) };
}

describe('ApiaryLocationField', () => {
  it('konum yoksa uyarır; "Konumu al" ve "Elle gir" sunar', async () => {
    const { props, view } = render();
    await view;

    expect(screen.getByText('Konum yok: hava uyarısı gelmez')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Konumu al' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Elle gir' }));

    expect(props.request).toHaveBeenCalled();
    expect(props.chooseManual).toHaveBeenCalled();
  });

  it('telefondan alınan konumu virgüllü gösterir; yeniden alınabilir ve kaldırılabilir', async () => {
    const { props, view } = render({
      value: { kind: 'gps', latitude: 39.9334, longitude: 32.8597 },
    });
    await view;

    expect(screen.getByText('39,9334, 32,8597')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Yeniden al' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Konumu kaldır' }));

    expect(props.request).toHaveBeenCalled();
    expect(props.clear).toHaveBeenCalled();
  });

  it('elle girişte alanları ve hatalarını gösterir', async () => {
    const { props, view } = render({
      value: { kind: 'manual', latitude: 'abc', longitude: '200' },
      latitudeError: 'invalid',
      longitudeError: 'out_of_range',
    });
    await view;

    await fireEvent.changeText(screen.getByLabelText('Enlem'), '39');
    expect(props.setLatitude).toHaveBeenCalledWith('39');
    expect(screen.getByText('Sayı olarak yaz, ör. 39,9334.')).toBeOnTheScreen();
    expect(screen.getByText('Boylam -180 ile 180 arasında olmalı.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Telefondan al' })).toBeOnTheScreen();
  });

  it('konum alınamadıysa nedenini söyler; alınırken düğme meşguldür', async () => {
    await render({ failure: 'services_disabled', locating: true }).view;

    expect(screen.getByRole('alert')).toHaveTextContent(/Telefonun konumu kapalı/);
    expect(screen.getByRole('button', { name: 'Konumu al' })).toBeBusy();
  });

  it('açık rıza panelini gösterir ve kararları iletir', async () => {
    const { props, view } = render({ consentVisible: true });
    await view;

    await fireEvent.press(screen.getByRole('button', { name: 'Konumumu kullan' }));
    expect(props.allow).toHaveBeenCalled();
  });
});
