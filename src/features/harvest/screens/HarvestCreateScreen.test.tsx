import { createDictationView } from '@/test-utils/dictation-mock';
import { IDS } from '@/test-utils/domain-fixtures';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { useHarvestForm, type HarvestFormView } from '../hooks/useHarvestForm';

import { HarvestCreateScreen } from './HarvestCreateScreen';

jest.mock('../hooks/useHarvestForm', () => ({ useHarvestForm: jest.fn() }));
const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
const mockUseForm = jest.mocked(useHarvestForm);

const view = (overrides: Partial<HarvestFormView> = {}): HarvestFormView => ({
  loaded: true,
  numbers: [3],
  values: { harvestedOn: '20.08.2026', frameCount: '', weightKg: '12', notes: '' },
  errors: {},
  failed: false,
  conflicts: null,
  setHarvestedOn: jest.fn(),
  setFrameCount: jest.fn(),
  setWeightKg: jest.fn(),
  setNotes: jest.fn(),
  dictation: createDictationView(),
  submit: jest.fn(() => false),
  confirm: jest.fn(() => false),
  dismissConflicts: jest.fn(),
  ...overrides,
});

beforeEach(() => jest.clearAllMocks());

describe('HarvestCreateScreen', () => {
  it('formu gösterir, kimlikleri hook’a verir; kaydedince geri döner', async () => {
    const v = view({ submit: jest.fn(() => true) });
    mockUseForm.mockReturnValue(v);
    await renderWithProviders(<HarvestCreateScreen hiveIds={[IDS.hive]} />);

    expect(mockUseForm).toHaveBeenCalledWith([IDS.hive]);
    expect(screen.getByText('No. 3 kovanı')).toBeOnTheScreen();
    expect(screen.queryByText('Arınma süresi dolmadı')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Sağımı kaydet' }));
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('çakışmada uyarıyı gösterir; vazgeç kapatır, "Yine de kaydet" kaydedip geri döner', async () => {
    const v = view({
      conflicts: [
        {
          hiveId: IDS.hive,
          hiveNumber: 3,
          treatmentId: IDS.record,
          productCode: 'amitraz',
          safeOn: '2026-08-25',
        },
      ],
      confirm: jest.fn(() => true),
    });
    mockUseForm.mockReturnValue(v);
    await renderWithProviders(<HarvestCreateScreen hiveIds={[IDS.hive]} />);

    expect(screen.getByText('No. 3 · amitraz')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Vazgeç' }));
    expect(v.dismissConflicts).toHaveBeenCalled();
    expect(mockRouter.back).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Yine de kaydet' }));
    expect(v.confirm).toHaveBeenCalled();
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('süren ilaçlamada uyarıyı kapatıp bitiş ekranını açar', async () => {
    const v = view({
      conflicts: [
        {
          hiveId: IDS.hive,
          hiveNumber: 3,
          treatmentId: IDS.record,
          productCode: 'oxalic-acid',
          safeOn: null,
        },
      ],
    });
    mockUseForm.mockReturnValue(v);
    await renderWithProviders(<HarvestCreateScreen hiveIds={[IDS.hive]} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Bitiş tarihini gir' }));
    expect(v.dismissConflicts).toHaveBeenCalled();
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/treatments/[id]/end',
      params: { id: IDS.record },
    });
    expect(mockRouter.back).not.toHaveBeenCalled();
  });

  it('kaydedilemezse geri dönmez', async () => {
    mockUseForm.mockReturnValue(view());
    await renderWithProviders(<HarvestCreateScreen hiveIds={[IDS.hive]} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Sağımı kaydet' }));
    expect(mockRouter.back).not.toHaveBeenCalled();
  });

  it('kovan bulunamazsa bunu söyler', async () => {
    mockUseForm.mockReturnValue(view({ numbers: [] }));
    await renderWithProviders(<HarvestCreateScreen hiveIds={[]} />);
    expect(screen.getByText('Kovan bulunamadı')).toBeOnTheScreen();
  });
});
