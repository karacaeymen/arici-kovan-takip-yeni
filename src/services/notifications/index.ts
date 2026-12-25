import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { getPushTokensClient } from '../../data/api/push-tokens.client';

import {
  createPushNotificationService,
  type PushNotificationService,
} from './PushNotificationService';

// Push bildirim servisinin gerçek bağımlılıklarla kurulduğu yer (TODO.md T5.5).

let service: PushNotificationService | undefined;

export function getPushNotificationService(): PushNotificationService {
  service ??= createPushNotificationService({
    client: getPushTokensClient(),
    notifications: Notifications,
    platform: Platform.OS,
    projectId: (Constants.expoConfig?.extra?.eas as { projectId?: string } | undefined)?.projectId,
  });
  return service;
}

export type {
  PushNotificationService,
  PushRegistration,
  SessionSource,
} from './PushNotificationService';
