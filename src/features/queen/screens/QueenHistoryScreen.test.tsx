import { IDS } from '@/test-utils/domain-fixtures';
import {
  createQueenFormView,
  createQueenHistoryView,
  createQueenSummary,
} from '@/test-utils/queen-mock';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { useQueenForm } from '../hooks/useQueenForm';
import { useQueenHistory } from '../hooks/useQueenHistory';

import { QueenHistoryScreen } from './QueenHistoryScreen';

jest.mock('../hooks/useQueenHistory', () => ({ useQueenHistory: jest.fn() }));
jest.mock('../hooks/useQueenForm', () => ({ useQueenForm: jest.fn() }));
const mockScreenOptions = jest.fn();
jest.mock('expo-router', () => ({
  Stack: {
    Screen: ({ options }: { options: unknown }) => {
      mockScreenOptions(options);
      return null;
    },
  },
}));

const mockUseHistory = jest.mocked(useQueenHistory);
const mockUseForm = jest.mocked(useQueenForm);

beforeEach(() => {
  jest.clearAllMocks();
  mockUseForm.mockReturnValue(createQueenFormView());
});

describe('QueenHistoryScreen', () => {
  it('şu anki kraliçeyi ve önceki kraliçeleri gösterir; başlıkta kovan numarası', async () => {
    const history = createQueenHistoryView({
      current: createQueenSummary(),
      past: [
        createQueenSummary({
          color: 'red',
          yearColor: 'red',
          yearLabel: '23',
          queen: { id: 'eski', birthYear: 2023, endedOn: '2026-05-12', endReason: 'replaced' },
        }),
      ],
    });
    mockUseHistory.mockReturnValue(history);
    await renderWithProviders(<QueenHistoryScreen hiveId={IDS.hive} />);

    expect(mockUseHistory).toHaveBeenCalledWith(IDS.hive);
    expect(mockUseForm).toHaveBeenCalledWith(history.hive);
    expect(mockScreenOptions).toHaveBeenCalledWith({ title: 'No. 12 kraliçesi' });
    expect(screen.getByText('2025 doğumlu · Mavi')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Önceki kraliçeler' })).toBeOnTheScreen();
    expect(screen.getByText('2023 doğumlu · Kırmızı')).toBeOnTheScreen();
  });

  it('"Kraliçe ekle" formu açar; kraliçe yoksa önceki kraliçeler bölümü yoktur', async () => {
    const form = createQueenFormView();
    mockUseForm.mockReturnValue(form);
    mockUseHistory.mockReturnValue(createQueenHistoryView());
    await renderWithProviders(<QueenHistoryScreen hiveId={IDS.hive} />);

    expect(screen.queryByText('Önceki kraliçeler')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Kraliçe ekle' }));
    expect(form.start).toHaveBeenCalled();
  });

  it('form açıkken formu gösterir; kraliçe varsa önceki kraliçeyi sorar', async () => {
    const form = createQueenFormView({ open: true });
    mockUseForm.mockReturnValue(form);
    mockUseHistory.mockReturnValue(createQueenHistoryView({ current: createQueenSummary() }));
    await renderWithProviders(<QueenHistoryScreen hiveId={IDS.hive} />);

    expect(screen.getByText('Önceki kraliçeye ne oldu?')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Kraliçeyi kaydet' }));
    expect(form.submit).toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Vazgeç' }));
    expect(form.cancel).toHaveBeenCalled();
  });

  it('kovan silindiyse bulunamadı mesajı gösterir', async () => {
    mockUseHistory.mockReturnValue(createQueenHistoryView({ hive: null }));
    await renderWithProviders(<QueenHistoryScreen hiveId={IDS.hive} />);
    expect(screen.getByText('Kovan bulunamadı')).toBeOnTheScreen();
  });

  it('yüklenirken boş ekran gösterir', async () => {
    mockUseHistory.mockReturnValue(createQueenHistoryView({ loaded: false }));
    await renderWithProviders(<QueenHistoryScreen hiveId={IDS.hive} />);
    expect(screen.queryByText('Şu anki kraliçe')).toBeNull();
  });
});
