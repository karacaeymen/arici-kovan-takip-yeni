import { createDictationView } from '@/test-utils/dictation-mock';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { useTreatmentForm, type TreatmentFormView } from '../hooks/useTreatmentForm';

import { TreatmentCreateScreen } from './TreatmentCreateScreen';

jest.mock('../hooks/useTreatmentForm', () => ({ useTreatmentForm: jest.fn() }));
const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
const mockUseForm = jest.mocked(useTreatmentForm);

const VALUES = {
  productCode: '',
  productName: null,
  startedOn: '23.12.2026',
  endedOn: '',
  dose: '',
  withdrawalDays: '',
  notes: '',
};

const view = (overrides: Partial<TreatmentFormView> = {}): TreatmentFormView => ({
  loaded: true,
  numbers: [3, 7],
  products: [{ code: 'rulamit_va', name: 'Rulamit-Va', withdrawalDays: 30 }],
  values: VALUES,
  errors: {},
  failed: false,
  preview: null,
  change: jest.fn(),
  selectProduct: jest.fn(),
  setProductText: jest.fn(),
  setNotes: jest.fn(),
  dictation: createDictationView(),
  submit: jest.fn(() => false),
  ...overrides,
});

beforeEach(() => jest.clearAllMocks());

describe('TreatmentCreateScreen', () => {
  it('kovan numaralarını gösterir, seçimleri hook’a iletir; kaydedince geri döner', async () => {
    const v = view({ submit: jest.fn(() => true), preview: { kind: 'until', date: '22.01.2027' } });
    mockUseForm.mockReturnValue(v);
    const ids = ['a', 'b'];
    await renderWithProviders(<TreatmentCreateScreen hiveIds={ids} />);

    expect(mockUseForm).toHaveBeenCalledWith(ids);
    expect(screen.getByText('2 kovan ilaçlanacak')).toBeOnTheScreen();
    expect(screen.getByText('No. 3, 7')).toBeOnTheScreen();
    expect(
      screen.getByText('Bal hasadı şu tarihe kadar yapılmamalı: 22.01.2027'),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'İlaç seç' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Rulamit-Va, Arınma: 30 gün' }));
    expect(v.selectProduct).toHaveBeenCalledWith(v.products[0]);
    await fireEvent.changeText(screen.getByLabelText('Arınma süresi (gün)'), '30');
    expect(v.change).toHaveBeenCalledWith({ withdrawalDays: '30' });
    await fireEvent.press(screen.getByRole('button', { name: 'İlaçlamayı kaydet' }));
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('çok kovanı kısaltır, hataları gösterir ve kaydedemezse kalır', async () => {
    mockUseForm.mockReturnValue(
      view({
        numbers: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
        products: [],
        errors: { productCode: 'required' },
        failed: true,
      }),
    );
    await renderWithProviders(<TreatmentCreateScreen hiveIds={['a']} />);

    expect(screen.getByText('No. 1, 2, 3, 4, 5, 6, 7, 8 ve 2 kovan daha')).toBeOnTheScreen();
    expect(screen.getByText('İlacı seç ya da adını yaz.')).toBeOnTheScreen();
    expect(screen.getByText('Kaydedilemedi. Tekrar dene.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'İlaçlamayı kaydet' }));
    expect(mockRouter.back).not.toHaveBeenCalled();
  });

  it('kovan bulunamazsa bunu söyler', async () => {
    mockUseForm.mockReturnValue(view({ numbers: [] }));
    await renderWithProviders(<TreatmentCreateScreen hiveIds={['a']} />);
    expect(screen.getByText('Kovan bulunamadı')).toBeOnTheScreen();
  });
});
