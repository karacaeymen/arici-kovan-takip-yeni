import { IDS } from '@/test-utils/domain-fixtures';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { useFeedingForm, type FeedingFormView } from '../hooks/useFeedingForm';

import { FeedingCreateScreen } from './FeedingCreateScreen';

jest.mock('../hooks/useFeedingForm', () => ({ useFeedingForm: jest.fn() }));
const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
const mockUseFeedingForm = jest.mocked(useFeedingForm);

const view = (overrides: Partial<FeedingFormView> = {}): FeedingFormView => ({
  loaded: true,
  numbers: [1, 2, 5],
  values: { feedType: 'sugar_syrup', amount: '1,5', unit: 'l', fedOn: '23.12.2026', notes: '' },
  errors: {},
  failed: false,
  total: { hiveCount: 3, amountPerHive: 1.5, unit: 'l', total: 4.5 },
  change: jest.fn(),
  setFeedType: jest.fn(),
  setNotes: jest.fn(),
  dictation: { available: false, status: 'idle', issue: null, toggle: jest.fn() },
  submit: jest.fn(() => false),
  ...overrides,
});

beforeEach(() => jest.clearAllMocks());

describe('FeedingCreateScreen', () => {
  it('kovanları ve toplamı gösterir; değişiklikleri iletir, kaydedilince geri döner', async () => {
    const v = view({ submit: jest.fn(() => true) });
    mockUseFeedingForm.mockReturnValue(v);
    await renderWithProviders(<FeedingCreateScreen hiveIds={[IDS.hive]} />);

    expect(mockUseFeedingForm).toHaveBeenCalledWith([IDS.hive]);
    expect(screen.getByText('3 kovan beslenecek')).toBeOnTheScreen();
    expect(screen.getByText('No. 1, 2, 5')).toBeOnTheScreen();
    expect(screen.getByText('3 kovan × 1,5 L = 4,5 L')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('radio', { name: 'Polen keki' }));
    expect(v.setFeedType).toHaveBeenCalledWith('pollen_patty');
    await fireEvent.press(screen.getByRole('radio', { name: 'kg' }));
    expect(v.change).toHaveBeenCalledWith({ unit: 'kg' });
    await fireEvent.changeText(screen.getByDisplayValue('1,5'), '2');
    expect(v.change).toHaveBeenCalledWith({ amount: '2' });
    await fireEvent.changeText(screen.getByDisplayValue('23.12.2026'), '22.12.2026');
    expect(v.change).toHaveBeenCalledWith({ fedOn: '22.12.2026' });

    await fireEvent.press(screen.getByRole('button', { name: 'Beslemeyi kaydet' }));
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('kaydedilemezse ekranda kalır ve hataları gösterir', async () => {
    mockUseFeedingForm.mockReturnValue(
      view({
        values: { feedType: null, amount: '', unit: 'l', fedOn: '1.1', notes: '' },
        errors: { feedType: 'required', amount: 'required', fedOn: 'invalid' },
        total: null,
        failed: true,
      }),
    );
    await renderWithProviders(<FeedingCreateScreen hiveIds={[IDS.hive]} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Beslemeyi kaydet' }));
    expect(mockRouter.back).not.toHaveBeenCalled();
    expect(screen.getByText('Ne verildiğini seç.')).toBeOnTheScreen();
    expect(screen.getByText('Kovan başına miktarı yaz.')).toBeOnTheScreen();
    expect(screen.getByText('Tarihi GG.AA.YYYY düzeninde yaz (ör. 12.05.2026).')).toBeOnTheScreen();
    expect(screen.getByText('Kaydedilemedi. Tekrar dene.')).toBeOnTheScreen();
    expect(screen.queryByText(/kovan ×/)).toBeNull();
  });

  it('çok kovanda numaraları kısaltır', async () => {
    const numbers = Array.from({ length: 12 }, (_, i) => i + 1);
    mockUseFeedingForm.mockReturnValue(view({ numbers }));
    await renderWithProviders(<FeedingCreateScreen hiveIds={[IDS.hive]} />);
    expect(screen.getByText('No. 1, 2, 3, 4, 5, 6, 7, 8 ve 4 kovan daha')).toBeOnTheScreen();
  });

  it('kovanlar bulunamazsa bunu söyler', async () => {
    mockUseFeedingForm.mockReturnValue(view({ numbers: [] }));
    await renderWithProviders(<FeedingCreateScreen hiveIds={[IDS.hive]} />);
    expect(screen.getByText('Kovan bulunamadı')).toBeOnTheScreen();
  });
});
