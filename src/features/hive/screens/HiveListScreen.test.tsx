import { IDS } from '@/test-utils/domain-fixtures';
import { createHive, createHiveListView, createHiveSelectionView } from '@/test-utils/hive-mock';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { useHiveList } from '../hooks/useHiveList';
import { useHiveSelection } from '../hooks/useHiveSelection';

import { HiveListScreen } from './HiveListScreen';

jest.mock('../hooks/useHiveList', () => ({ useHiveList: jest.fn() }));
jest.mock('../hooks/useHiveSelection', () => ({ useHiveSelection: jest.fn() }));
const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  Stack: { Screen: () => null },
}));

const mockUseHiveList = jest.mocked(useHiveList);
const mockUseSelection = jest.mocked(useHiveSelection);

const items = (count: number) =>
  Array.from({ length: count }, (_, i) => ({
    hive: createHive({ id: `kovan-${i + 1}`, number: i + 1 }),
    apiaryName: null,
  }));

beforeEach(() => {
  jest.clearAllMocks();
  mockUseSelection.mockReturnValue(createHiveSelectionView());
});

describe('HiveListScreen', () => {
  it('arılığın kovanlarını listeler; "Kovan ekle" arılıkla eklemeye gider', async () => {
    mockUseHiveList.mockReturnValue(createHiveListView({ items: items(3), apiaryName: 'Yayla' }));
    await renderWithProviders(<HiveListScreen apiaryId={IDS.apiary} />);

    expect(mockUseHiveList).toHaveBeenCalledWith(IDS.apiary);
    expect(screen.getByText('No. 3')).toBeOnTheScreen();
    expect(screen.getByText('3 kovan')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Kovan ekle' }));
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/hives/new',
      params: { apiaryId: IDS.apiary },
    });
  });

  it('"QR okut" bütün kovanlar listesinde de tarayıcıyı açar', async () => {
    mockUseHiveList.mockReturnValue(createHiveListView({ items: items(1) }));
    await renderWithProviders(<HiveListScreen apiaryId={null} />);

    expect(screen.queryByRole('button', { name: 'Kovan ekle' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'QR okut' }));
    expect(mockRouter.push).toHaveBeenCalledWith('/scanner');
  });

  it('kovana dokununca kovan detayına gider', async () => {
    mockUseHiveList.mockReturnValue(createHiveListView({ items: items(2) }));
    await renderWithProviders(<HiveListScreen apiaryId={null} />);

    await fireEvent.press(screen.getByRole('button', { name: 'No. 2' }));

    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/hives/[id]',
      params: { id: 'kovan-2' },
    });
  });

  it('200 kovanlık listeyi sanal çizer: hepsi birden render edilmez', async () => {
    mockUseHiveList.mockReturnValue(createHiveListView({ items: items(200) }));
    await renderWithProviders(<HiveListScreen apiaryId={null} />);

    expect(screen.getByText('No. 1')).toBeOnTheScreen();
    expect(screen.queryByText('No. 200')).toBeNull();
    expect(screen.getAllByRole('button', { name: /^No\. / }).length).toBeLessThan(50);
  });

  it('hiç kovan yokken ve filtreye uyan yokken farklı mesaj gösterir', async () => {
    mockUseHiveList.mockReturnValue(createHiveListView({ items: [], total: 0 }));
    const view = await renderWithProviders(<HiveListScreen apiaryId={IDS.apiary} />);
    expect(screen.getByText('Henüz kovan yok')).toBeOnTheScreen();

    mockUseHiveList.mockReturnValue(createHiveListView({ items: [], total: 5 }));
    await view.rerender(<HiveListScreen apiaryId={IDS.apiary} />);
    expect(screen.getByText('Eşleşen kovan yok')).toBeOnTheScreen();
  });

  it('seçim modunda toplu işlem çubuğu çıkar; seçilen kovan işaretlidir', async () => {
    mockUseHiveList.mockReturnValue(createHiveListView({ items: items(3) }));
    const selection = createHiveSelectionView({ selecting: true, selectedIds: ['kovan-2'] });
    mockUseSelection.mockReturnValue(selection);
    await renderWithProviders(<HiveListScreen apiaryId={IDS.apiary} />);

    expect(mockUseSelection).toHaveBeenCalledWith(['kovan-1', 'kovan-2', 'kovan-3']);
    expect(screen.getByText('1 kovan seçildi')).toBeOnTheScreen();
    expect(screen.getByRole('checkbox', { name: 'No. 2' })).toBeChecked();
    expect(screen.queryByRole('button', { name: 'Kovan ekle' })).toBeNull();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'No. 1' }));
    expect(selection.toggle).toHaveBeenCalledWith('kovan-1');
  });

  it('"Besle" ve "İlaçla" seçilen kovanlarla toplu formu açar, seçimi kapatır', async () => {
    mockUseHiveList.mockReturnValue(createHiveListView({ items: items(3) }));
    const selection = createHiveSelectionView({
      selecting: true,
      selectedIds: ['kovan-1', 'kovan-3'],
    });
    mockUseSelection.mockReturnValue(selection);
    await renderWithProviders(<HiveListScreen apiaryId={IDS.apiary} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Besle' }));
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/feedings/new',
      params: { ids: 'kovan-1,kovan-3' },
    });
    await fireEvent.press(screen.getByRole('button', { name: 'İlaçla' }));
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/treatments/new',
      params: { ids: 'kovan-1,kovan-3' },
    });
    expect(selection.cancel).toHaveBeenCalledTimes(2);
  });
});
