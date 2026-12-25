import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { AppState, Linking } from 'react-native';

import {
  DEFAULT_NOTIFICATION_SETTINGS,
  effectiveReminderTime,
  type NotificationSettings,
  shiftTime,
} from '../../../domain/notifications/reminder-plan';
import {
  getLocalNotificationService,
  type NotificationPermission,
} from '../../../services/notifications';

/**
 * Bildirim ayarları (TODO.md T5.4): uygulamadaki ayar (`settings`) ve telefonun izni
 * (`permission`) ayrı ayrı verilir. Değişiklik ekranda hemen görünür, kaydedilemezse geri alınır.
 */
export function useNotificationSettings() {
  const service = getLocalNotificationService();
  const [settings, setSettings] = useState<NotificationSettings | null>(null);
  const [permission, setPermission] = useState<NotificationPermission | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  /** Kaydedildiği bilinen son ayar; depo okunamazsa buna dönülür. */
  const saved = useRef<NotificationSettings | null>(null);
  /** Son değişikliğin sırası; önceki değişikliğin sonucu ekrandaki yeni değeri ezmesin. */
  const lastChange = useRef(0);
  const wasGranted = useRef(false);

  const load = useCallback(async () => {
    const order = lastChange.current;
    setLoadFailed(false);
    try {
      const stored = await service.getSettings();
      if (order !== lastChange.current) return;
      saved.current = stored;
      setSettings(stored);
    } catch {
      setLoadFailed(true);
    }
  }, [service]);

  const applyPermission = useCallback(
    (next: NotificationPermission) => {
      setPermission(next);
      // İzin yeni verildiyse (burada ya da telefon ayarlarında) hatırlatmalar hemen kurulur.
      if (next.granted && !wasGranted.current) void service.reschedule().catch(() => {});
      wasGranted.current = next.granted;
    },
    [service],
  );

  // Ekrana her gelişte ve telefon ayarlarından dönünce yeniden okunur.
  useFocusEffect(
    useCallback(() => {
      const readPermission = () => void service.getPermission().then(applyPermission, () => {});
      void load();
      readPermission();
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') readPermission();
      });
      return () => subscription.remove();
    }, [service, load, applyPermission]),
  );

  const change = async (patch: Partial<NotificationSettings>): Promise<void> => {
    const order = ++lastChange.current;
    setSettings((current) => current && { ...current, ...patch });
    setSaveFailed(false);
    try {
      saved.current = await service.updateSettings(patch);
    } catch {
      setSaveFailed(true);
      // Kayıt yapılıp yalnızca planlama başarısız olmuş olabilir; ekran depodakini gösterir.
      saved.current = await service.getSettings().catch(() => saved.current);
    }
    if (order === lastChange.current) setSettings(saved.current);
  };

  return {
    /** `null`: henüz okunmadı. */
    settings,
    /** Telefonun bildirim izni; `null`: henüz okunmadı. */
    permission,
    /** Hatırlatmanın gerçekte geleceği saat (sessiz saatler hesaba katılmış). */
    effectiveTime: settings ? effectiveReminderTime(settings) : '',
    loadFailed,
    saveFailed,
    reload: load,
    setTaskReminders: (taskReminders: boolean) => change({ taskReminders }),
    shiftReminderTime: async (minutes: number) => {
      if (settings) await change({ reminderTime: shiftTime(settings.reminderTime, minutes) });
    },
    setQuietHoursEnabled: (enabled: boolean) =>
      change({ quietHours: enabled ? DEFAULT_NOTIFICATION_SETTINGS.quietHours : null }),
    shiftQuietHours: async (edge: 'start' | 'end', minutes: number) => {
      const quiet = settings?.quietHours;
      if (quiet)
        await change({ quietHours: { ...quiet, [edge]: shiftTime(quiet[edge], minutes) } });
    },
    /** İzni ister; telefon artık sormuyorsa telefon ayarlarını açar. */
    askPermission: async () => {
      try {
        if (permission?.canAskAgain) applyPermission(await service.requestPermission());
        else await Linking.openSettings();
      } catch {
        // Pencere ya da ayarlar açılamadı; düğme yerinde kalır, yeniden denenebilir.
      }
    },
  };
}

export type NotificationSettingsView = ReturnType<typeof useNotificationSettings>;
