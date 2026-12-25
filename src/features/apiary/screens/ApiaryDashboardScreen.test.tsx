import { Text } from 'react-native';

import { IDS } from '@/test-utils/domain-fixtures';
import { renderWithProviders, screen } from '@/test-utils/render';

import { useApiaryAlerts } from '../hooks/useApiaryAlerts';
import { useApiaryStats } from '../hooks/useApiaryStats';

import { ApiaryDashboardScreen } from './ApiaryDashboardScreen';

jest.mock('../hooks/useApiaryStats', () => ({ useApiaryStats: jest.fn() }));
jest.mock('../hooks/useApiaryAlerts', () => ({ useApiaryAlerts: jest.fn() }));

const STATS = {
  totalHives: 4,
  activeHives: 4,
  inspectedRecently: 4,
  notInspectedRecently: 0,
  inWithdrawal: 0,
  seasonHoneyKg: 0,
  averageVarroaPercent: null,
};

beforeEach(() => {
  jest.mocked(useApiaryStats).mockReturnValue({ loaded: true, stats: STATS });
  jest.mocked(useApiaryAlerts).mockReturnValue({
    loaded: true,
    alerts: [{ kind: 'highVarroa', hives: [{ number: 9 }] }],
  });
});

describe('ApiaryDashboardScreen', () => {
  it('hava yerini, uyarıları ve sayıları arılığın hook’larıyla gösterir', async () => {
    await renderWithProviders(
      <ApiaryDashboardScreen id={IDS.apiary} weatherCard={<Text>Hava kartı</Text>} />,
    );

    expect(useApiaryStats).toHaveBeenCalledWith(IDS.apiary);
    expect(useApiaryAlerts).toHaveBeenCalledWith(IDS.apiary);
    expect(screen.getByText('Hava kartı')).toBeOnTheScreen();
    expect(screen.getByLabelText('Varroa yüksek, Kovan 9')).toBeOnTheScreen();
    expect(screen.getByLabelText('Aktif kovan: 4 / 4')).toBeOnTheScreen();
  });

  it('her kart kendi verisi gelince görünür', async () => {
    jest.mocked(useApiaryStats).mockReturnValue({ loaded: false, stats: STATS });
    await renderWithProviders(
      <ApiaryDashboardScreen id={IDS.apiary} weatherCard={<Text>Hava kartı</Text>} />,
    );

    expect(screen.getByRole('header', { name: 'Uyarılar' })).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'Durum' })).toBeNull();
  });
});
