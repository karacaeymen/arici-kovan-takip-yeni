import { createApiary } from '@/test-utils/apiary-mock';
import { IDS } from '@/test-utils/domain-fixtures';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { useApiary, useApiaryHiveCount, useCurrentBusiness } from '../hooks/useApiaries';
import { useClimateProfiles } from '../hooks/useClimateProfiles';

import { ApiaryDetailScreen } from './ApiaryDetailScreen';

jest.mock('../hooks/useApiaries', () => ({
  useApiaries: jest.fn(),
  useApiary: jest.fn(),
  useApiaryHiveCount: jest.fn(),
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
  jest.mocked(useApiaryHiveCount).mockReturnValue({ loaded: true, count: 0 });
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

  it('kovan sayısını gösterir; tekli ve toplu eklemeye arılıkla gider', async () => {
    mockUseApiary.mockReturnValue({ loaded: true, apiary: createApiary() });
    jest.mocked(useApiaryHiveCount).mockReturnValue({ loaded: true, count: 12 });
    await renderWithProviders(<ApiaryDetailScreen id={IDS.apiary} />);

    expect(screen.getByText('12 kovan')).toBeOnTheScreen();
    expect(screen.queryByText('Henüz kovan yok')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Kovanları gör' }));
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/hives',
      params: { apiaryId: IDS.apiary },
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Kovan ekle' }));
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/hives/new',
      params: { apiaryId: IDS.apiary },
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Toplu ekle' }));
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/hives/bulk-new',
      params: { apiaryId: IDS.apiary },
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Özet panel' }));
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/apiaries/[id]/dashboard',
      params: { id: IDS.apiary },
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Toplu denetim' }));
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/inspections/session',
      params: { apiaryId: IDS.apiary },
    });
  });
});
