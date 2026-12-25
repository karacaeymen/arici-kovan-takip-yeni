import { IDS } from '@/test-utils/domain-fixtures';
import {
  createFeeding,
  createHiveTimelineView,
  createQueen,
  createTreatment,
} from '@/test-utils/hive-timeline-mock';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { useHiveTimeline } from '../hooks/useHiveTimeline';

import { HiveDetailScreen } from './HiveDetailScreen';

jest.mock('../hooks/useHiveTimeline', () => ({ useHiveTimeline: jest.fn() }));
const mockRouter = { push: jest.fn() };
const mockScreenOptions = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  Stack: {
    Screen: ({ options }: { options: unknown }) => {
      mockScreenOptions(options);
      return null;
    },
  },
}));

const mockUseTimeline = jest.mocked(useHiveTimeline);

beforeEach(() => jest.clearAllMocks());

describe('HiveDetailScreen', () => {
  it('özet kartını, hızlı işlemleri ve zaman çizelgesini gösterir', async () => {
    const queen = createQueen();
    mockUseTimeline.mockReturnValue(
      createHiveTimelineView({
        overview: {
          queen: { queen, color: 'blue', yearLabel: '25', ageYears: 1 },
          lastInspection: null,
          withdrawal: { treatment: createTreatment(), endsOn: '2026-06-17', ongoing: false },
        },
        events: [
          { kind: 'feeding', id: 'f', date: '2026-06-07', stamp: '', record: createFeeding() },
        ],
      }),
    );
    await renderWithProviders(<HiveDetailScreen hiveId={IDS.hive} />);

    expect(mockUseTimeline).toHaveBeenCalledWith(IDS.hive);
    expect(mockScreenOptions).toHaveBeenCalledWith({ title: 'No. 12 kovanı' });
    expect(screen.getByText('Ana kovan')).toBeOnTheScreen();
    expect(screen.getByText('Kraliçe: 2025 doğumlu · 1 yaşında')).toBeOnTheScreen();
    expect(
      screen.getByText('Arınma süresi: 17.06.2026 gününe kadar bal sağma (Oksalik asit)'),
    ).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Geçmiş' })).toBeOnTheScreen();
    expect(screen.getByText('Besleme')).toBeOnTheScreen();
  });

  it.each([
    ['Denetle', { pathname: '/inspections/[hiveId]/new', params: { hiveId: IDS.hive } }],
    ['İlaçla', { pathname: '/treatments/new', params: { ids: IDS.hive } }],
    ['Besle', { pathname: '/feedings/new', params: { ids: IDS.hive } }],
    ['Bal sağ', { pathname: '/harvests/new', params: { ids: IDS.hive } }],
    ['Taşı', { pathname: '/hives/relocate', params: { ids: IDS.hive } }],
    ['QR etiket', { pathname: '/hives/qr-print', params: { ids: IDS.hive } }],
    ['Kraliçe', { pathname: '/hives/[id]/queen', params: { id: IDS.hive } }],
  ])('"%s" ilgili ekranı bu kovanla açar', async (label, route) => {
    mockUseTimeline.mockReturnValue(createHiveTimelineView());
    await renderWithProviders(<HiveDetailScreen hiveId={IDS.hive} />);
    await fireEvent.press(screen.getByRole('button', { name: label }));
    expect(mockRouter.push).toHaveBeenCalledWith(route);
  });

  it('süren ilaçlamada bitiş ekranını ilaçlamanın kimliğiyle açar', async () => {
    const treatment = createTreatment({ endedOn: null });
    mockUseTimeline.mockReturnValue(
      createHiveTimelineView({
        events: [
          {
            kind: 'treatment',
            id: `treatment:${treatment.id}`,
            date: treatment.startedOn,
            stamp: '',
            record: treatment,
            withdrawalEndsOn: '2026-06-15',
          },
        ],
      }),
    );
    await renderWithProviders(<HiveDetailScreen hiveId={IDS.hive} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Bitiş tarihini gir' }));
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/treatments/[id]/end',
      params: { id: treatment.id },
    });
  });

  it('kayıt yoksa zaman çizelgesinde boş durum gösterir', async () => {
    mockUseTimeline.mockReturnValue(createHiveTimelineView());
    await renderWithProviders(<HiveDetailScreen hiveId={IDS.hive} />);
    expect(screen.getByText('Henüz kayıt yok')).toBeOnTheScreen();
  });

  it('kovan bulunamazsa boş durum gösterir; yüklenmeden hiçbir şey çizmez', async () => {
    mockUseTimeline.mockReturnValue(createHiveTimelineView({ hive: null }));
    await renderWithProviders(<HiveDetailScreen hiveId={IDS.hive} />);
    expect(screen.getByText('Kovan bulunamadı')).toBeOnTheScreen();

    mockUseTimeline.mockReturnValue(createHiveTimelineView({ loaded: false }));
    await renderWithProviders(<HiveDetailScreen hiveId={IDS.hive} />);
    expect(screen.queryByText('Denetle')).toBeNull();
  });
});
