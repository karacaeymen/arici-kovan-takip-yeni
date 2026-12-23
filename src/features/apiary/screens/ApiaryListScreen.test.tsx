import { createApiary } from '@/test-utils/apiary-mock';
import { IDS } from '@/test-utils/domain-fixtures';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { useApiaries, useCurrentBusiness } from '../hooks/useApiaries';
import { useClimateProfiles } from '../hooks/useClimateProfiles';

import { ApiaryListScreen } from './ApiaryListScreen';

jest.mock('../hooks/useApiaries', () => ({
  useApiaries: jest.fn(),
  useApiary: jest.fn(),
  useCurrentBusiness: jest.fn(),
}));
jest.mock('../hooks/useApiaryForm', () => ({ useApiaryForm: jest.fn() }));
jest.mock('../hooks/useClimateProfiles', () => ({ useClimateProfiles: jest.fn() }));
const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  Stack: { Screen: () => null },
}));

const mockUseApiaries = jest.mocked(useApiaries);

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useCurrentBusiness).mockReturnValue({ loaded: true, businessId: IDS.business });
  jest.mocked(useClimateProfiles).mockReturnValue([{ code: 'ege', label: 'Ege' }]);
});

describe('ApiaryListScreen', () => {
  it('arılıkları listeler ve detayına gider', async () => {
    mockUseApiaries.mockReturnValue({
      loaded: true,
      businessId: IDS.business,
      apiaries: [createApiary({ latitude: 39.9, longitude: 32.8, locationSource: 'gps' })],
    });
    await renderWithProviders(<ApiaryListScreen />);

    expect(screen.getByText('1 arılık')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Yayla Arılığı, Konum kayıtlı' }));
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/apiaries/[id]',
      params: { id: IDS.apiary },
    });

    await fireEvent.press(screen.getByRole('button', { name: 'Arılık ekle' }));
    expect(mockRouter.push).toHaveBeenCalledWith('/apiaries/new');

    await fireEvent.press(screen.getByRole('button', { name: 'QR okut' }));
    expect(mockRouter.push).toHaveBeenCalledWith('/scanner');
  });

  it('arılık yoksa boş durumdan eklemeye yönlendirir', async () => {
    mockUseApiaries.mockReturnValue({ loaded: true, businessId: IDS.business, apiaries: [] });
    await renderWithProviders(<ApiaryListScreen />);

    expect(screen.getByText('Henüz arılığın yok')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Arılık ekle' }));
    expect(mockRouter.push).toHaveBeenCalledWith('/apiaries/new');
  });
});
