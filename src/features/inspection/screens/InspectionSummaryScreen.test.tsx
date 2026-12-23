import type { Inspection } from '@/domain/entities/inspection';
import { createHive } from '@/test-utils/hive-mock';
import { IDS } from '@/test-utils/domain-fixtures';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import {
  type InspectionSessionSummaryView,
  useInspectionSessionSummary,
} from '../hooks/useInspectionSession';
import type { InspectionSession } from '../services';

import { InspectionSummaryScreen } from './InspectionSummaryScreen';

jest.mock('../hooks/useInspectionSession', () => ({ useInspectionSessionSummary: jest.fn() }));
jest.mock('../services', () => ({}));
const mockRouter = { push: jest.fn(), back: jest.fn(), dismissTo: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
const mockUseSummary = jest.mocked(useInspectionSessionSummary);

const SESSION = { id: IDS.session, apiaryId: IDS.apiary } as InspectionSession;
const inspection = { broodFrames: 5, queenStatus: 'queenless' } as Inspection;

const view = (
  overrides: Partial<InspectionSessionSummaryView> = {},
): InspectionSessionSummaryView => ({
  session: SESSION,
  progress: { total: 3, done: 2, inspected: 1, skipped: 1, position: 3 },
  rows: [
    {
      hive: createHive({ id: IDS.hive, number: 1 }),
      status: 'inspected',
      inspection,
      varroaRate: 3.5,
      needsAttention: true,
    },
    { hive: createHive({ id: IDS.record, number: 2 }), status: 'skipped' },
    { hive: createHive({ id: IDS.apiary2, number: 3 }), status: 'pending' },
  ],
  close: jest.fn(),
  ...overrides,
});

beforeEach(() => jest.clearAllMocks());

describe('InspectionSummaryScreen', () => {
  it('sayıları ve kovanları sonuçlarıyla gösterir; kovana basınca kovan açılır', async () => {
    mockUseSummary.mockReturnValue(view());
    await renderWithProviders(<InspectionSummaryScreen />);

    expect(screen.getByText('1 denetlendi · 1 atlandı · 1 bakılmadı')).toBeOnTheScreen();
    expect(screen.getByText('5 yavrulu · Kraliçe: Kraliçesiz · Varroa %3,5')).toBeOnTheScreen();
    expect(screen.getByText('Atlandı')).toBeOnTheScreen();
    expect(screen.getByText('Bakılmadı')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: /^No\. 2 kovanı/ }));
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/hives/[id]',
      params: { id: IDS.record },
    });
  });

  it('"Denetimi bitir" oturumu kapatıp arılığa döner; bekleyen varsa denetime dönülebilir', async () => {
    const v = view();
    mockUseSummary.mockReturnValue(v);
    await renderWithProviders(<InspectionSummaryScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Denetime dön' }));
    expect(mockRouter.back).toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Denetimi bitir' }));
    expect(v.close).toHaveBeenCalled();
    expect(mockRouter.dismissTo).toHaveBeenCalledWith({
      pathname: '/apiaries/[id]',
      params: { id: IDS.apiary },
    });
  });

  it('oturum yoksa boş durum gösterir', async () => {
    mockUseSummary.mockReturnValue(view({ session: null, progress: null, rows: [] }));
    await renderWithProviders(<InspectionSummaryScreen />);
    expect(screen.getByText('Devam eden denetim yok')).toBeOnTheScreen();
  });
});
