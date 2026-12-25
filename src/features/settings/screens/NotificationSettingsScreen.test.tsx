import { createNotificationSettingsView } from '@/test-utils/notification-settings-mock';
import { fireEvent, renderWithProviders, screen } from '@/test-utils/render';

import {
  type NotificationSettingsView,
  useNotificationSettings,
} from '../hooks/useNotificationSettings';

import { NotificationSettingsScreen } from './NotificationSettingsScreen';

jest.mock('../hooks/useNotificationSettings', () => ({ useNotificationSettings: jest.fn() }));

async function setup(overrides: Partial<NotificationSettingsView> = {}) {
  const view = createNotificationSettingsView(overrides);
  jest.mocked(useNotificationSettings).mockReturnValue(view);
  await renderWithProviders(<NotificationSettingsScreen />);
  return view;
}

const SETTINGS = createNotificationSettingsView().settings!;

describe('NotificationSettingsScreen', () => {
  it('hatırlatmayı, saatini ve sessiz saatleri değiştirir', async () => {
    const view = await setup();

    await fireEvent.press(screen.getByRole('switch', { name: 'Görev hatırlatmaları' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Hatırlatma saati artır' }));
    await fireEvent.press(screen.getByRole('switch', { name: 'Sessiz saatler' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Bitiş saati artır' }));

    expect(view.setTaskReminders).toHaveBeenCalledWith(false);
    expect(view.shiftReminderTime).toHaveBeenCalledWith(30);
    expect(view.setQuietHoursEnabled).toHaveBeenCalledWith(false);
    expect(view.shiftQuietHours).toHaveBeenCalledWith('end', 30);
    expect(screen.queryByText(/sessiz saatlere denk geliyor/)).toBeNull();
    expect(screen.queryByText('Telefonun bildirim izni kapalı')).toBeNull();
  });

  it('sessiz saate düşen hatırlatmanın gerçekte kaçta geleceğini söyler', async () => {
    await setup({ settings: { ...SETTINGS, reminderTime: '06:30' }, effectiveTime: '07:00' });
    expect(
      screen.getByText(
        'Bu saat sessiz saatlere denk geliyor. Bildirim görev günü saat 07:00 olunca gelir.',
      ),
    ).toBeOnTheScreen();
  });

  it('hatırlatmalar kapalıyken saatler görünmez', async () => {
    await setup({ settings: { ...SETTINGS, taskReminders: false } });
    expect(screen.queryByText('Hatırlatma saati')).toBeNull();
    expect(screen.queryByText('Sessiz saatler')).toBeNull();
  });

  it('anahtar açık ama izin yoksa bunu söyler ve izin ister', async () => {
    const view = await setup({ permission: { granted: false, canAskAgain: true } });

    expect(screen.getByRole('switch', { name: 'Görev hatırlatmaları' })).toBeChecked();
    expect(
      screen.getByText('Hatırlatmalar burada açık ama telefon izin vermediği için gelmiyor.'),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Bildirimlere izin ver' }));
    expect(view.askPermission).toHaveBeenCalled();
  });

  it('izin kalıcı reddedildiyse telefon ayarlarına götürür', async () => {
    const view = await setup({
      settings: { ...SETTINGS, taskReminders: false },
      permission: { granted: false, canAskAgain: false },
    });

    expect(
      screen.getByText('Hatırlatmaları açsan da telefon izin vermeden gelmez.'),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Telefon ayarlarını aç' }));
    expect(view.askPermission).toHaveBeenCalled();
  });

  it('kaydetme hatasını gösterir', async () => {
    await setup({ saveFailed: true });
    expect(screen.getByRole('alert')).toHaveTextContent('Değişiklik uygulanamadı. Tekrar dene.');
  });

  it('ayar okunamadıysa tekrar denenir', async () => {
    const view = await setup({ settings: null, loadFailed: true });
    expect(screen.getByRole('alert')).toHaveTextContent('Bildirim ayarları okunamadı.');
    await fireEvent.press(screen.getByRole('button', { name: 'Tekrar dene' }));
    expect(view.reload).toHaveBeenCalled();
  });
});
