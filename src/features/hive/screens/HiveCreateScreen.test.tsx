import { createApiary } from '@/test-utils/apiary-mock';
import { IDS } from '@/test-utils/domain-fixtures';
import { createHive, createHiveFormView } from '@/test-utils/hive-mock';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { useHiveApiary } from '../hooks/useHiveApiary';
import { useHiveForm } from '../hooks/useHiveForm';

import { HiveCreateScreen } from './HiveCreateScreen';

jest.mock('../hooks/useHiveApiary', () => ({ useHiveApiary: jest.fn() }));
jest.mock('../hooks/useHiveForm', () => ({ useHiveForm: jest.fn() }));
const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));

const mockUseHiveApiary = jest.mocked(useHiveApiary);
const mockUseHiveForm = jest.mocked(useHiveForm);
const APIARY = createApiary();

beforeEach(() => {
  jest.clearAllMocks();
  mockUseHiveApiary.mockReturnValue({ loaded: true, apiary: APIARY });
});

describe('HiveCreateScreen', () => {
  it('formu arılıkla kurar; kaydedilince arılığa geri döner', async () => {
    mockUseHiveForm.mockReturnValue(createHiveFormView({ submit: jest.fn(() => createHive()) }));
    await renderWithProviders(<HiveCreateScreen apiaryId={IDS.apiary} />);

    expect(mockUseHiveApiary).toHaveBeenCalledWith(IDS.apiary);
    expect(mockUseHiveForm).toHaveBeenCalledWith(APIARY);
    expect(screen.getByText('Yayla Arılığı arılığına eklenecek')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Kovanı kaydet' }));
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('kaydedilemezse ekranda kalır', async () => {
    mockUseHiveForm.mockReturnValue(createHiveFormView());
    await renderWithProviders(<HiveCreateScreen apiaryId={IDS.apiary} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Kovanı kaydet' }));
    expect(mockRouter.back).not.toHaveBeenCalled();
  });

  it('arılık silinmişse bunu söyler', async () => {
    mockUseHiveApiary.mockReturnValue({ loaded: true, apiary: null });
    mockUseHiveForm.mockReturnValue(createHiveFormView({ ready: false }));
    await renderWithProviders(<HiveCreateScreen apiaryId={IDS.apiary} />);

    expect(screen.getByText('Arılık bulunamadı')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Kovanı kaydet' })).toBeNull();
  });
});
