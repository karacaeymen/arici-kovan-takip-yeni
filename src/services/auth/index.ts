import * as SecureStore from 'expo-secure-store';
import { AppState } from 'react-native';

import { getAuthClient } from '../../data/api/auth.client';
import { getRepositories } from '../../data/repositories';
import { systemClock } from '../../lib/clock';
import {
  registerBackgroundRefresh,
  unregisterBackgroundRefresh,
} from '../background/backgroundTasks';
import { getLocalNotificationService, getPushNotificationService } from '../notifications';
import { getSyncCoordinator, syncStore } from '../sync';

import { type AuthService, createAuthService } from './AuthService';

// Oturum servisinin gerçek bağımlılıklarla kurulduğu tek yer (TODO.md T1.7).

/** Telefondaki yerel verinin hangi hesaba ait olduğu (güvenli depoda; çıkışta silinmez). */
export const LOCAL_DATA_OWNER_KEY = 'auth.localDataOwner';

let service: AuthService | undefined;

export function getAuthService(): AuthService {
  service ??= createAuthService({
    client: getAuthClient(),
    // Senkron motoru ve görev hatırlatmaları (T5.4) ilk girişte kurulur; oturum yokken
    // veritabanı/istemci açılmaz. Hatırlatmalar yerel veri bu hesaba hazırlandıktan sonra kurulur.
    sync: {
      start: () => {
        getSyncCoordinator().start();
        getLocalNotificationService().start();
        void registerBackgroundRefresh();
      },
      stop: () => {
        getSyncCoordinator().stop();
        getLocalNotificationService().stop();
      },
    },
    appState: AppState,
    localData: {
      getOwner: () => SecureStore.getItemAsync(LOCAL_DATA_OWNER_KEY),
      setOwner: (userId) => SecureStore.setItemAsync(LOCAL_DATA_OWNER_KEY, userId),
      wipe: () => {
        getRepositories(systemClock).localData.wipeAll();
        syncStore.update({ lastSyncedAt: null, rejectedCount: 0 });
      },
    },
    // Push belirteci girişte kaydedilir, çıkıştan önce silinir (T5.5); çıkan hesabın görev
    // hatırlatmaları da silinir (T5.4). İkisi birbirini beklemez; hatası çıkışı durdurmaz.
    beforeSignOut: async () => {
      await Promise.allSettled([
        getPushNotificationService().unregister(),
        getLocalNotificationService().cancelAll(),
        unregisterBackgroundRefresh(),
      ]);
    },
  });
  getPushNotificationService().start(service);
  return service;
}

export { AuthRequestError } from '../../data/api/auth.client';
export type { AuthErrorKind, AuthUser } from '../../data/api/auth.client';
export type { AuthService, SessionSnapshot, SessionStatus } from './AuthService';
export { OTP_CODE_LENGTH, RESEND_COOLDOWN_SECONDS } from './loginInput';
