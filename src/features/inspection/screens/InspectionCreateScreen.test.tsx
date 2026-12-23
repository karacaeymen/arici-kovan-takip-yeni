import { createHive } from '@/test-utils/hive-mock';
import { IDS } from '@/test-utils/domain-fixtures';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { useInspectionForm, type InspectionFormView } from '../hooks/useInspectionForm';
import { EMPTY_INSPECTION_FORM } from '../services';

import { InspectionCreateScreen } from './InspectionCreateScreen';

jest.mock('../hooks/useInspectionForm', () => ({ useInspectionForm: jest.fn() }));
jest.mock('../services', () => ({
  EMPTY_INSPECTION_FORM: jest.requireActual('../services/InspectionService').EMPTY_INSPECTION_FORM,
}));
const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
const mockUseForm = jest.mocked(useInspectionForm);

const view = (overrides: Partial<InspectionFormView> = {}): InspectionFormView => ({
  loaded: true,
  hive: createHive({ number: 12 }),
  values: EMPTY_INSPECTION_FORM,
  errors: {},
  failed: false,
  varroa: null,
  change: jest.fn(),
  setVarroaMethod: jest.fn(),
  setNotes: jest.fn(),
  dictation: { available: false, status: 'idle', issue: null, toggle: jest.fn() },
  submit: jest.fn(() => false),
  ...overrides,
});

beforeEach(() => jest.clearAllMocks());

describe('InspectionCreateScreen', () => {
  it('bölümleri gösterir, seçimleri hook’a iletir; kaydedince geri döner', async () => {
    const v = view({ submit: jest.fn(() => true) });
    mockUseForm.mockReturnValue(v);
    await renderWithProviders(<InspectionCreateScreen hiveId={IDS.hive} />);

    expect(mockUseForm).toHaveBeenCalledWith(IDS.hive);
    expect(screen.getByText('No. 12 kovanı')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('radio', { name: 'Yumurta var' }));
    expect(v.change).toHaveBeenCalledWith({ queenStatus: 'eggs_seen' });
    await fireEvent.press(screen.getByRole('radio', { name: 'Alkol yıkama' }));
    expect(v.setVarroaMethod).toHaveBeenCalledWith('alcohol_wash');
    await fireEvent.press(screen.getByRole('button', { name: 'Denetimi kaydet' }));
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('varroa oranını ve düzeyini, alan hatalarını ve boş form uyarısını gösterir', async () => {
    mockUseForm.mockReturnValue(
      view({
        values: {
          ...EMPTY_INSPECTION_FORM,
          varroaMethod: 'sugar_roll',
          varroaMiteCount: '',
          varroaSampleSize: '300',
        },
        errors: { varroaMiteCount: 'required', form: 'empty' },
        varroa: { ratePercent: 3.5, level: 'high' },
      }),
    );
    await renderWithProviders(<InspectionCreateScreen hiveId={IDS.hive} />);

    expect(screen.getByText('Bulaşıklık: yüz arıda 3,5 akar')).toBeOnTheScreen();
    expect(screen.getByText('Yüksek: ilaçlamayı düşün')).toBeOnTheScreen();
    expect(screen.getByText('Sayıyı yaz.')).toBeOnTheScreen();
    expect(screen.getByText('Kaydetmek için en az bir bilgi gir.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Denetimi kaydet' }));
    expect(mockRouter.back).not.toHaveBeenCalled();
  });

  it('kovan bulunamazsa bunu söyler', async () => {
    mockUseForm.mockReturnValue(view({ hive: null }));
    await renderWithProviders(<InspectionCreateScreen hiveId={IDS.hive} />);
    expect(screen.getByText('Kovan bulunamadı')).toBeOnTheScreen();
  });
});
