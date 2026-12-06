import { createApiary, createApiaryFormView } from '@/test-utils/apiary-mock';
import { IDS } from '@/test-utils/domain-fixtures';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { useApiary, useCurrentBusiness } from '../hooks/useApiaries';
import { useApiaryForm } from '../hooks/useApiaryForm';
import { useClimateProfiles } from '../hooks/useClimateProfiles';

import { ApiaryEditScreen } from './ApiaryEditScreen';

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
const mockUseApiaryForm = jest.mocked(useApiaryForm);

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useCurrentBusiness).mockReturnValue({ loaded: true, businessId: IDS.business });
  jest.mocked(useClimateProfiles).mockReturnValue([{ code: 'ege', label: 'Ege' }]);
});

describe('ApiaryEditScreen', () => {
  it('aynı formu kayıtla kurar; kaydedilince geri döner', async () => {
    const apiary = createApiary();
    mockUseApiary.mockReturnValue({ loaded: true, apiary });
    mockUseApiaryForm.mockReturnValue(createApiaryFormView({ submit: jest.fn(() => apiary) }));
    await renderWithProviders(<ApiaryEditScreen id={IDS.apiary} />);

    expect(mockUseApiary).toHaveBeenCalledWith(IDS.apiary);
    expect(mockUseApiaryForm).toHaveBeenCalledWith({ mode: 'edit', apiary });
    await fireEvent.press(screen.getByRole('button', { name: 'Değişiklikleri kaydet' }));
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('arılık yoksa bunu söyler', async () => {
    mockUseApiary.mockReturnValue({ loaded: true, apiary: null });
    mockUseApiaryForm.mockReturnValue(createApiaryFormView());
    await renderWithProviders(<ApiaryEditScreen id={IDS.apiary} />);

    expect(screen.getByText('Arılık bulunamadı')).toBeOnTheScreen();
  });
});
