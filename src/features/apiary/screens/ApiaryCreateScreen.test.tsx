import { createApiary, createApiaryFormView } from '@/test-utils/apiary-mock';
import { IDS } from '@/test-utils/domain-fixtures';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { useCurrentBusiness } from '../hooks/useApiaries';
import { useApiaryForm } from '../hooks/useApiaryForm';
import { useClimateProfiles } from '../hooks/useClimateProfiles';

import { ApiaryCreateScreen } from './ApiaryCreateScreen';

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

const mockUseApiaryForm = jest.mocked(useApiaryForm);

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useCurrentBusiness).mockReturnValue({ loaded: true, businessId: IDS.business });
  jest.mocked(useClimateProfiles).mockReturnValue([{ code: 'ege', label: 'Ege' }]);
});

describe('ApiaryCreateScreen', () => {
  it('işletmeyle form kurar; kaydedilince detaya geçer', async () => {
    const form = createApiaryFormView({ submit: jest.fn(() => createApiary()) });
    mockUseApiaryForm.mockReturnValue(form);
    await renderWithProviders(<ApiaryCreateScreen />);

    expect(mockUseApiaryForm).toHaveBeenCalledWith({ mode: 'create', businessId: IDS.business });
    await fireEvent.press(screen.getByRole('button', { name: 'Arılığı kaydet' }));
    expect(mockRouter.replace).toHaveBeenCalledWith({
      pathname: '/apiaries/[id]',
      params: { id: IDS.apiary },
    });
  });

  it('kaydedilemezse ekranda kalır', async () => {
    mockUseApiaryForm.mockReturnValue(createApiaryFormView());
    await renderWithProviders(<ApiaryCreateScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Arılığı kaydet' }));
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });
});
