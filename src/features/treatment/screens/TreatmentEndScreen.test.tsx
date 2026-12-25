import { IDS } from '@/test-utils/domain-fixtures';
import { createTreatment } from '@/test-utils/hive-timeline-mock';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import { type TreatmentEndView, useTreatmentEnd } from '../hooks/useTreatmentEnd';

import { TreatmentEndScreen } from './TreatmentEndScreen';

jest.mock('../hooks/useTreatmentEnd', () => ({ useTreatmentEnd: jest.fn() }));
const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
const mockUseEnd = jest.mocked(useTreatmentEnd);

const view = (overrides: Partial<TreatmentEndView> = {}): TreatmentEndView => ({
  loaded: true,
  treatment: createTreatment({ endedOn: null, startedOn: '2026-12-20' }),
  productName: 'Oksalik asit',
  alreadyEnded: false,
  values: { endedOn: '23.12.2026' },
  errors: {},
  failed: false,
  preview: { kind: 'until', date: '06.01.2027' },
  setEndedOn: jest.fn(),
  submit: jest.fn(() => false),
  ...overrides,
});

beforeEach(() => jest.clearAllMocks());

describe('TreatmentEndScreen', () => {
  it('ilacı, başlangıcı ve önizlemeyi gösterir; bitişi iletir, kaydedince geri döner', async () => {
    const v = view({ submit: jest.fn(() => true) });
    mockUseEnd.mockReturnValue(v);
    await renderWithProviders(<TreatmentEndScreen treatmentId={IDS.record} />);

    expect(mockUseEnd).toHaveBeenCalledWith(IDS.record);
    expect(screen.getByText('Oksalik asit')).toBeOnTheScreen();
    expect(screen.getByText('Başlangıç: 20.12.2026')).toBeOnTheScreen();
    expect(
      screen.getByText('Bal hasadı şu tarihe kadar yapılmamalı: 06.01.2027'),
    ).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText('Bitiş günü'), '22.12.2026');
    expect(v.setEndedOn).toHaveBeenCalledWith('22.12.2026');
    await fireEvent.press(screen.getByRole('button', { name: 'Bitişi kaydet' }));
    expect(v.submit).toHaveBeenCalled();
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('alan ve kayıt hatalarını gösterir; kaydedemezse kalır', async () => {
    mockUseEnd.mockReturnValue(view({ errors: { endedOn: 'future' }, preview: null }));
    const { rerender } = await renderWithProviders(<TreatmentEndScreen treatmentId={IDS.record} />);
    expect(screen.getByText('Bitiş bugünden sonra olamaz.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Bitişi kaydet' }));
    expect(mockRouter.back).not.toHaveBeenCalled();

    mockUseEnd.mockReturnValue(view({ errors: { form: 'already_ended' } }));
    await rerender(<TreatmentEndScreen treatmentId={IDS.record} />);
    expect(screen.getByText('Bu ilaçlamanın bitiş günü zaten girilmiş.')).toBeOnTheScreen();

    mockUseEnd.mockReturnValue(view({ failed: true }));
    await rerender(<TreatmentEndScreen treatmentId={IDS.record} />);
    expect(screen.getByText('Kaydedilemedi. Tekrar dene.')).toBeOnTheScreen();
  });

  it('kayıt yoksa ya da bitiş zaten girilmişse bunu söyler', async () => {
    mockUseEnd.mockReturnValue(view({ treatment: null }));
    const { rerender } = await renderWithProviders(<TreatmentEndScreen treatmentId={IDS.record} />);
    expect(screen.getByText('İlaçlama bulunamadı')).toBeOnTheScreen();

    mockUseEnd.mockReturnValue(view({ alreadyEnded: true }));
    await rerender(<TreatmentEndScreen treatmentId={IDS.record} />);
    expect(screen.getByText('Bitiş günü girilmiş')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Bitişi kaydet' })).toBeNull();
  });

  it('yüklenmeden form çizmez', async () => {
    mockUseEnd.mockReturnValue(view({ loaded: false }));
    await renderWithProviders(<TreatmentEndScreen treatmentId={IDS.record} />);
    expect(screen.queryByRole('button', { name: 'Bitişi kaydet' })).toBeNull();
  });
});
