import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { getRepositories } from '../../data/repositories';
import { t, type TranslationKey } from '../../i18n';
import { systemClock } from '../../lib/clock';

import {
  createLocalNotificationService,
  type LocalNotificationService,
} from './LocalNotificationService';

// Görev hatırlatma servisinin gerçek bağımlılıklarla kurulduğu yer (TODO.md T5.4). Bildirim
// metni burada çevrilir: `i18n`'i servis katmanında yalnızca bu dosya import edebilir
// (eslint.config.js istisnası); servisin kendisi çeviriyi parametre olarak alır.

let service: LocalNotificationService | undefined;

export function getLocalNotificationService(): LocalNotificationService {
  if (!service) {
    const repositories = getRepositories(systemClock);
    service = createLocalNotificationService({
      tasks: repositories.tasks,
      businesses: {
        listIds: () =>
          repositories.businesses
            .query()
            .all()
            .map(({ id }) => id),
      },
      notifications: {
        getPermissionsAsync: () => Notifications.getPermissionsAsync(),
        getAllScheduledNotificationsAsync: () => Notifications.getAllScheduledNotificationsAsync(),
        scheduleNotificationAsync: ({ identifier, content, trigger }) =>
          Notifications.scheduleNotificationAsync({
            identifier,
            content,
            trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, ...trigger },
          }),
        cancelScheduledNotificationAsync: (id) =>
          Notifications.cancelScheduledNotificationAsync(id),
        ...(Platform.OS === 'android'
          ? {
              setNotificationChannelAsync: (id: string, { name }: { name: string }) =>
                Notifications.setNotificationChannelAsync(id, {
                  name,
                  importance: AndroidImportance.DEFAULT,
                }),
            }
          : {}),
      },
      storage: SecureStore,
      translate: (key, params) => t(key as TranslationKey, params),
      clock: systemClock,
      localChanges: { subscribe: (listener) => repositories.outbox.onLocalChange(listener) },
    });
  }
  return service;
}

export type { LocalNotificationService, RescheduleResult } from './LocalNotificationService';
export type { NotificationSettings, QuietHours } from '../../domain/notifications/reminder-plan';
