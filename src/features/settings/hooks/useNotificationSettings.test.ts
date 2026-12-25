import { act, renderHook } from '@testing-library/react-native';
import { AppState, Linking } from 'react-native';

import type { NotificationSettings } from '@/domain/notifications/reminder-plan';

import { useNotificationSettings } from './useNotificationSettings';

jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => () => void) =>
    jest.requireActual<typeof import('react')>('react').useEffect(effect, [effect]),
}));
const mockService = {
  getSettings: jest.fn(),
  updateSettings: jest.fn(),
  getPermission: jest.fn(),
  requestPermission: jest.fn(),
  reschedule: jest.fn(),
};
jest.mock('../../../services/notifications', () => ({
  getLocalNotificationService: () => mockService,
}));

const DEFAULTS: NotificationSettings = {
  taskReminders: true,
  reminderTime: '08:00',
  quietHours: { start: '22:00', end: '07:00' },
};
let stored: NotificationSettings;

function deferred() {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const render = async () => (await renderHook(() => useNotificationSettings())).result;

beforeEach(() => {
  jest.clearAllMocks();
  stored = DEFAULTS;
  mockService.getSettings.mockReset().mockImplementation(async () => stored);
  mockService.updateSettings
    .mockReset()
    .mockImplementation(async (patch: Partial<NotificationSettings>) => {
      stored = { ...stored, ...patch };
      return stored;
    });
  mockService.getPermission.mockReset().mockResolvedValue({ granted: true, canAskAgain: true });
  mockService.requestPermission.mockReset().mockResolvedValue({ granted: true, canAskAgain: true });
  mockService.reschedule.mockReset().mockResolvedValue(undefined);
});

describe('useNotificationSettings', () => {
  it('ayarı ve izni okur; saatleri kaydırır ve sessiz saatleri açıp kapatır', async () => {
    const result = await render();
    expect(result.current.settings).toEqual(DEFAULTS);
    expect(result.current.permission?.granted).toBe(true);
    expect(result.current.effectiveTime).toBe('08:00');

    await act(async () => result.current.shiftReminderTime(-30));
    await act(async () => result.current.shiftQuietHours('end', 60));
    expect(stored).toEqual({
      taskReminders: true,
      reminderTime: '07:30',
      quietHours: { start: '22:00', end: '08:00' },
    });
    expect(result.current.effectiveTime).toBe('08:00');

    await act(async () => result.current.setQuietHoursEnabled(false));
    expect(result.current.settings?.quietHours).toBeNull();
    expect(result.current.effectiveTime).toBe('07:30');
    await act(async () => result.current.setQuietHoursEnabled(true));
    expect(result.current.settings?.quietHours).toEqual(DEFAULTS.quietHours);
  });

  it('değişiklik hemen görünür; kaydedilemezse eski hâline döner ve hata verir', async () => {
    const save = deferred();
    mockService.updateSettings.mockImplementationOnce(() => save.promise);
    const result = await render();

    await act(async () => void result.current.setTaskReminders(false));
    expect(result.current.settings?.taskReminders).toBe(false);

    await act(async () => save.reject(new Error('depo')));
    expect(result.current.settings?.taskReminders).toBe(true);
    expect(result.current.saveFailed).toBe(true);

    await act(async () => result.current.setTaskReminders(false));
    expect(result.current.settings?.taskReminders).toBe(false);
    expect(result.current.saveFailed).toBe(false);
  });

  it('kayıt başarısızken depo da okunamıyorsa bilinen son ayara döner', async () => {
    const result = await render();
    mockService.updateSettings.mockRejectedValueOnce(new Error('depo'));
    mockService.getSettings.mockRejectedValueOnce(new Error('depo'));

    await act(async () => result.current.setTaskReminders(false));

    expect(result.current.settings).toEqual(DEFAULTS);
    expect(result.current.saveFailed).toBe(true);
  });

  it('hızlı art arda değişiklikte son değer kalır; geciken ilk sonuç onu ezmez', async () => {
    const first = deferred();
    const second = deferred();
    mockService.updateSettings
      .mockImplementationOnce(() =>
        first.promise.then(() => ({ ...DEFAULTS, reminderTime: '08:30' })),
      )
      .mockImplementationOnce(() =>
        second.promise.then(() => ({ ...DEFAULTS, reminderTime: '09:00' })),
      );
    const result = await render();

    await act(async () => void result.current.shiftReminderTime(30));
    await act(async () => void result.current.shiftReminderTime(30));
    expect(mockService.updateSettings).toHaveBeenLastCalledWith({ reminderTime: '09:00' });

    await act(async () => first.resolve());
    expect(result.current.settings?.reminderTime).toBe('09:00');
    await act(async () => second.resolve());
    expect(result.current.settings?.reminderTime).toBe('09:00');
  });

  it('ayar okunamazsa hata verir; tekrar denenince yüklenir', async () => {
    mockService.getSettings.mockRejectedValueOnce(new Error('depo'));
    const result = await render();
    expect(result.current).toMatchObject({ settings: null, loadFailed: true });

    await act(async () => result.current.reload());
    expect(result.current).toMatchObject({ settings: DEFAULTS, loadFailed: false });
  });

  it('izin ister; verilince hatırlatmaları kurar', async () => {
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    mockService.getPermission.mockResolvedValue({ granted: false, canAskAgain: true });
    const result = await render();
    expect(mockService.reschedule).not.toHaveBeenCalled();

    await act(async () => result.current.askPermission());

    expect(result.current.permission?.granted).toBe(true);
    expect(mockService.reschedule).toHaveBeenCalledTimes(1);
    expect(openSettings).not.toHaveBeenCalled();
  });

  it('telefon artık sormuyorsa ayarları açar; dönünce izni tazeler ve hatırlatmaları kurar', async () => {
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    const listen = jest.spyOn(AppState, 'addEventListener');
    mockService.getPermission.mockResolvedValueOnce({ granted: false, canAskAgain: false });
    const result = await render();

    await act(async () => result.current.askPermission());
    expect(openSettings).toHaveBeenCalled();
    expect(mockService.requestPermission).not.toHaveBeenCalled();

    const listener = listen.mock.calls.find(([event]) => event === 'change')?.[1];
    await act(async () => listener?.('active'));
    expect(result.current.permission?.granted).toBe(true);
    expect(mockService.reschedule).toHaveBeenCalledTimes(1);
  });
});
