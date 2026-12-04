import { createApiary } from '@/test-utils/apiary-mock';
import { IDS } from '@/test-utils/domain-fixtures';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { useApiary, useCurrentBusiness } from '../hooks/useApiaries';
import { useClimateProfiles } from '../hooks/useClimateProfiles';

import { ApiaryDetailScreen } from './ApiaryDetailScreen';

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

const mockUseApiary = jest.mocked(useApiary);

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useCurrentBusiness).mockReturnValue({ loaded: true, businessId: IDS.business });
  jest.mocked(useClimateProfiles).mockReturnValue([{ code: 'ege', label: 'Ege' }]);
});

describe('ApiaryDetailScreen', () => {
  it('bilgileri gösterir, bölge adını referanstan alır ve düzenlemeye gider', async () => {
    mockUseApiary.mockReturnValue({
      loaded: true,
      apiary: createApiary({ climateProfileCode: 'ege', notes: 'Kuzey yamacı' }),
    });
    await renderWithProviders(<ApiaryDetailScreen id={IDS.apiary} />);

    expect(screen.getByText('Ege')).toBeOnTheScreen();
    expect(screen.getByText('Kuzey yamacı')).toBeOnTheScreen();
    expect(screen.getByText('Henüz kovan yok')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Düzenle' }));
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/apiaries/[id]/edit',
      params: { id: IDS.apiary },
    });
  });

  it('arılık silinmişse bunu söyler', async () => {
    mockUseApiary.mockReturnValue({ loaded: true, apiary: null });
    await renderWithProviders(<ApiaryDetailScreen id={IDS.apiary} />);

    expect(screen.getByText('Arılık bulunamadı')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Düzenle' })).toBeNull();
  });
});
