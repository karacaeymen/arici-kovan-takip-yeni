import { createApiary } from '@/test-utils/apiary-mock';
import { IDS } from '@/test-utils/domain-fixtures';
import { createBulkHiveView, createHive } from '@/test-utils/hive-mock';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { useBulkHiveCreate } from '../hooks/useBulkHiveCreate';
import { useHiveApiary } from '../hooks/useHiveApiary';

import { HiveBulkCreateScreen } from './HiveBulkCreateScreen';

jest.mock('../hooks/useHiveApiary', () => ({ useHiveApiary: jest.fn() }));
jest.mock('../hooks/useBulkHiveCreate', () => ({ useBulkHiveCreate: jest.fn() }));
const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));

const mockUseHiveApiary = jest.mocked(useHiveApiary);
const mockUseBulk = jest.mocked(useBulkHiveCreate);
const APIARY = createApiary();

beforeEach(() => {
  jest.clearAllMocks();
  mockUseHiveApiary.mockReturnValue({ loaded: true, apiary: APIARY });
});

describe('HiveBulkCreateScreen', () => {
  it('aralığı gösterir; düğme kaç kovan ekleneceğini söyler; eklenince geri döner', async () => {
    const bulk = createBulkHiveView({
      values: { from: '1', to: '12' },
      count: 12,
      submit: jest.fn(() => [createHive()]),
    });
    mockUseBulk.mockReturnValue(bulk);
    await renderWithProviders(<HiveBulkCreateScreen apiaryId={IDS.apiary} />);

    expect(mockUseBulk).toHaveBeenCalledWith(APIARY);
    expect(screen.getByText(/Yayla Arılığı arılığına numara aralığıyla/)).toBeOnTheScreen();
    expect(screen.getByText('12 kovan eklenecek: 1–12')).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText('Son numara'), '20');
    expect(bulk.setTo).toHaveBeenCalledWith('20');

    await fireEvent.press(screen.getByRole('button', { name: '12 kovanı ekle' }));
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('eklenemezse ekranda kalır ve beklenmedik hatayı gösterir', async () => {
    mockUseBulk.mockReturnValue(createBulkHiveView({ failed: true }));
    await renderWithProviders(<HiveBulkCreateScreen apiaryId={IDS.apiary} />);

    expect(screen.getByText('Kaydedilemedi. Tekrar dene.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Kovanları ekle' }));
    expect(mockRouter.back).not.toHaveBeenCalled();
  });

  it('arılık silinmişse bunu söyler', async () => {
    mockUseHiveApiary.mockReturnValue({ loaded: true, apiary: null });
    mockUseBulk.mockReturnValue(createBulkHiveView({ ready: false }));
    await renderWithProviders(<HiveBulkCreateScreen apiaryId={IDS.apiary} />);

    expect(screen.getByText('Arılık bulunamadı')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Kovanları ekle' })).toBeNull();
  });
});
