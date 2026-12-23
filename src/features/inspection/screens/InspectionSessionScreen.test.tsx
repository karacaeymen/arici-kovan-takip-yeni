import { createHive } from '@/test-utils/hive-mock';
import { IDS } from '@/test-utils/domain-fixtures';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import type { InspectionFormView } from '../hooks/useInspectionForm';
import { type InspectionSessionView, useInspectionSession } from '../hooks/useInspectionSession';
import { EMPTY_INSPECTION_FORM, type InspectionSession } from '../services';

import { InspectionSessionScreen } from './InspectionSessionScreen';

jest.mock('../hooks/useInspectionSession', () => ({ useInspectionSession: jest.fn() }));
jest.mock('../services', () => ({
  EMPTY_INSPECTION_FORM: jest.requireActual('../services/InspectionService').EMPTY_INSPECTION_FORM,
}));
const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
const mockUseSession = jest.mocked(useInspectionSession);

const form = (overrides: Partial<InspectionFormView> = {}): InspectionFormView => ({
  loaded: true,
  hive: createHive({ number: 7 }),
  values: EMPTY_INSPECTION_FORM,
  errors: {},
  failed: false,
  varroa: null,
  change: jest.fn(),
  setVarroaMethod: jest.fn(),
  setNotes: jest.fn(),
  dictation: { available: false, status: 'idle', issue: null, toggle: jest.fn() },
  submit: jest.fn(() => true),
  ...overrides,
});

const SESSION: InspectionSession = {
  id: IDS.session,
  businessId: IDS.business,
  apiaryId: IDS.apiary,
  hiveIds: [IDS.hive],
  currentHiveId: IDS.hive,
  results: {},
  startedAt: '2026-12-23T09:00:00.000Z',
  finishedAt: null,
};

const view = (overrides: Partial<InspectionSessionView> = {}): InspectionSessionView => ({
  ready: true,
  session: SESSION,
  progress: { total: 12, done: 4, inspected: 3, skipped: 1, position: 5 },
  currentResult: null,
  allDone: false,
  notice: null,
  dismissNotice: jest.fn(),
  form: form(),
  next: jest.fn(),
  previous: jest.fn(),
  skip: jest.fn(),
  finish: jest.fn(),
  ...overrides,
});

beforeEach(() => jest.clearAllMocks());

describe('InspectionSessionScreen', () => {
  it('ilerlemeyi ve kovanı gösterir; gezinme, atlama ve kayıt hook’a gider', async () => {
    const v = view();
    mockUseSession.mockReturnValue(v);
    await renderWithProviders(<InspectionSessionScreen apiaryId={IDS.apiary} />);

    expect(mockUseSession).toHaveBeenCalledWith({ apiaryId: IDS.apiary });
    expect(screen.getAllByText('4 / 12 kovan tamam').length).toBeGreaterThan(0);
    expect(screen.getByText('No. 7 kovanı')).toBeOnTheScreen();
    expect(screen.getByText('5 / 12')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Sonraki' }));
    expect(v.next).toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Önceki' }));
    expect(v.previous).toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Bu kovanı atla' }));
    expect(v.skip).toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Kaydet ve sıradakine geç' }));
    expect(v.form.submit).toHaveBeenCalled();
  });

  it('QR düğmesi tarayıcıyı oturum için açar; bitirince özete geçer', async () => {
    const v = view({ allDone: true });
    mockUseSession.mockReturnValue(v);
    await renderWithProviders(<InspectionSessionScreen />);

    expect(screen.getByText('Bütün kovanlara bakıldı.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'QR ile kovan seç' }));
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/scanner',
      params: { purpose: 'session' },
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Bitir ve özeti gör' }));
    expect(v.finish).toHaveBeenCalled();
    expect(mockRouter.push).toHaveBeenCalledWith('/inspections/summary');
  });

  it('denetlenmiş kovanı ve oturumda olmayan QR uyarısını gösterir', async () => {
    const v = view({
      currentResult: { status: 'inspected', inspectionId: IDS.record },
      notice: 'not_in_session',
    });
    mockUseSession.mockReturnValue(v);
    await renderWithProviders(<InspectionSessionScreen hiveId={IDS.hive} />);

    expect(screen.getByText('Denetlendi')).toBeOnTheScreen();
    expect(screen.getByText(/Yeniden kaydedersen yeni bir denetim eklenir/)).toBeOnTheScreen();
    expect(screen.getByText(/bu denetimde yok/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Tamam' }));
    expect(v.dismissNotice).toHaveBeenCalled();
  });

  it('oturum yoksa nasıl başlatılacağını söyler', async () => {
    mockUseSession.mockReturnValue(view({ session: null, progress: null, notice: 'no_hives' }));
    await renderWithProviders(<InspectionSessionScreen apiaryId={IDS.apiary} />);

    expect(screen.getByText('Devam eden denetim yok')).toBeOnTheScreen();
    expect(screen.getByText(/aktif kovan yok/)).toBeOnTheScreen();
  });
});
