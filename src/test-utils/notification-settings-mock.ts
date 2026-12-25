import type { NotificationSettingsView } from '../features/settings/hooks/useNotificationSettings';

/** `useNotificationSettings`'in testlerdeki karşılığı: varsayılan ayar, izin verilmiş. */
export function createNotificationSettingsView(
  overrides: Partial<NotificationSettingsView> = {},
): NotificationSettingsView {
  return {
    settings: {
      taskReminders: true,
      reminderTime: '08:00',
      quietHours: { start: '22:00', end: '07:00' },
    },
    permission: { granted: true, canAskAgain: true },
    effectiveTime: '08:00',
    loadFailed: false,
    saveFailed: false,
    reload: jest.fn(async () => {}),
    setTaskReminders: jest.fn(async () => {}),
    shiftReminderTime: jest.fn(async () => {}),
    setQuietHoursEnabled: jest.fn(async () => {}),
    shiftQuietHours: jest.fn(async () => {}),
    askPermission: jest.fn(async () => {}),
    ...overrides,
  };
}
