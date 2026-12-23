import { IDS } from '@/test-utils/domain-fixtures';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { useRelocation, type RelocationView } from '../hooks/useRelocation';

import { HiveRelocateScreen } from './HiveRelocateScreen';

jest.mock('../hooks/useRelocation', () => ({ useRelocation: jest.fn() }));
const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
const mockUseRelocation = jest.mocked(useRelocation);

const view = (overrides: Partial<RelocationView> = {}): RelocationView => ({
  loaded: true,
  numbers: [1, 2, 5],
  fromNames: ['Yayla Arılığı'],
  targets: [
    { id: IDS.apiary, name: 'Yayla Arılığı', current: true },
    { id: IDS.apiary2, name: 'Ova Arılığı', current: false },
  ],
  target: null,
  notes: '',
  errors: {},
  failed: false,
  setTarget: jest.fn(),
  setNotes: jest.fn(),
  submit: jest.fn(() => false),
  ...overrides,
});

beforeEach(() => jest.clearAllMocks());

describe('HiveRelocateScreen', () => {
  it('özeti ve hedefleri gösterir; hedef seçilir, taşınınca geri döner', async () => {
    const v = view({ submit: jest.fn(() => true) });
    mockUseRelocation.mockReturnValue(v);
    await renderWithProviders(<HiveRelocateScreen hiveIds={[IDS.hive]} />);

    expect(mockUseRelocation).toHaveBeenCalledWith([IDS.hive]);
    expect(screen.getByText('3 kovan taşınacak')).toBeOnTheScreen();
    expect(screen.getByText('No. 1, 2, 5')).toBeOnTheScreen();
    expect(screen.getByText('Şu an: Yayla Arılığı')).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Yayla Arılığı, Şu anki arılık' })).toBeDisabled();
    await fireEvent.press(screen.getByRole('radio', { name: 'Ova Arılığı' }));
    expect(v.setTarget).toHaveBeenCalledWith(IDS.apiary2);
    await fireEvent.press(screen.getByRole('button', { name: 'Taşı' }));
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('taşınamazsa ekranda kalır ve hataları gösterir', async () => {
    mockUseRelocation.mockReturnValue(view({ errors: { target: 'required' }, failed: true }));
    await renderWithProviders(<HiveRelocateScreen hiveIds={[IDS.hive]} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Taşı' }));
    expect(mockRouter.back).not.toHaveBeenCalled();
    expect(screen.getByText('Kovanların taşınacağı arılığı seç.')).toBeOnTheScreen();
    expect(screen.getByText('Taşınamadı. Tekrar dene.')).toBeOnTheScreen();
  });

  it('başka arılık yoksa ikinci arılığı eklemeyi söyler', async () => {
    mockUseRelocation.mockReturnValue(view({ targets: [view().targets[0]!] }));
    await renderWithProviders(<HiveRelocateScreen hiveIds={[IDS.hive]} />);
    expect(screen.getByText('Başka arılık yok')).toBeOnTheScreen();
  });

  it('kovanlar bulunamazsa bunu söyler', async () => {
    mockUseRelocation.mockReturnValue(view({ numbers: [], fromNames: [] }));
    await renderWithProviders(<HiveRelocateScreen hiveIds={[IDS.hive]} />);
    expect(screen.getByText('Kovan bulunamadı')).toBeOnTheScreen();
  });
});
