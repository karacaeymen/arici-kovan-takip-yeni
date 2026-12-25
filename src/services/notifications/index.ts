import { isRunningInExpoGo } from 'expo';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { getPushTokensClient } from '../../data/api/push-tokens.client';
import { getRepositories } from '../../data/repositories';
import { t, type TranslationKey } from '../../i18n';
import { systemClock } from '../../lib/clock';

import {
  createLocalNotificationService,
  type LocalNotificationService,
} from './LocalNotificationService';
import {
  createPushNotificationService,
  type PushNotificationService,
} from './PushNotificationService';

// Bildirim servislerinin gerçek bağımlılıklarla kurulduğu yer: push belirteci (TODO.md T5.5) ve
// görev hatırlatmaları (T5.4). Hatırlatma metni burada çevrilir: `i18n`'i servis katmanında
// yalnızca bu dosya import edebilir (eslint.config.js istisnası); servis çeviriyi parametre alır.

let service: PushNotificationService | undefined;

export function getPushNotificationService(): PushNotificationService {
  service ??= createPushNotificationService({
    client: getPushTokensClient(),
    notifications: Notifications,
    platform: Platform.OS,
    projectId: (Constants.expoConfig?.extra?.eas as { projectId?: string } | undefined)?.projectId,
    // Android'deki Expo Go'da push yok; dinleyici eklemek açılışta hata fırlatır (Faruk'un testi).
    remotePushAvailable: !(Platform.OS === 'android' && isRunningInExpoGo()),
  });
  return service;
}

let localService: LocalNotificationService | undefined;

export function getLocalNotificationService(): LocalNotificationService {
  if (!localService) {
    const repositories = getRepositories(systemClock);
    localService = createLocalNotificationService({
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
        requestPermissionsAsync: () => Notifications.requestPermissionsAsync(),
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
  return localService;
}

export type { NotificationSettings, QuietHours } from '../../domain/notifications/reminder-plan';
export type {
  LocalNotificationService,
  NotificationPermission,
  RescheduleResult,
} from './LocalNotificationService';
export type {
  PushNotificationService,
  PushRegistration,
  SessionSource,
} from './PushNotificationService';
