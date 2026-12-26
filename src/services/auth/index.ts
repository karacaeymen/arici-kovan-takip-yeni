import * as SecureStore from 'expo-secure-store';
import { AppState } from 'react-native';

import { getAuthClient } from '../../data/api/auth.client';
import { getDeleteAccountClient } from '../../data/api/delete-account.client';
import { getRepositories } from '../../data/repositories';
import { systemClock } from '../../lib/clock';
import {
  registerBackgroundRefresh,
  unregisterBackgroundRefresh,
} from '../background/backgroundTasks';
import { getLocalNotificationService, getPushNotificationService } from '../notifications';
import { bindSubscriptionToSession, getSubscriptionService } from '../subscription';
import { getSyncCoordinator, syncStore } from '../sync';
import { getClientWeatherService } from '../weather';

import {
  type AccountDeletionService,
  createAccountDeletionService,
} from './AccountDeletionService';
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
      wipe: wipeLocalData,
    },
    // Push belirteci girişte kaydedilir, çıkıştan önce silinir (T5.5); çıkan hesabın görev
    // hatırlatmaları ve arılıklarının hava tahminleri (T5.2) de silinir. Adımlar birbirini
    // beklemez; hatası çıkışı durdurmaz.
    beforeSignOut: async () => {
      await Promise.allSettled([
        getPushNotificationService().unregister(),
        getLocalNotificationService().cancelAll(),
        unregisterBackgroundRefresh(),
        Promise.resolve().then(() => getClientWeatherService().clear()),
      ]);
    },
  });
  getPushNotificationService().start(service);
  // Abonelik (T6.1): girişte RevenueCat'e bu kullanıcıyla girilir, çıkışta ve hesap silmede
  // (oturum `signedOut` olur) anonime dönülür. RevenueCat'teki müşteri kaydı silinmez (gizli
  // anahtar ister); mağaza aboneliğini kullanıcı kendisi iptal eder.
  bindSubscriptionToSession(getSubscriptionService(), service);
  return service;
}

/**
 * Kullanıcının yerel kayıtlarını, outbox'ı ve senkron imlecini siler; senkron durumunu sıfırlar.
 * Başka hesapla girişte ve hesap silmede çalışır. Hava tahminleri (T5.2) ve bildirim ayarları
 * (T5.4) da silinir: yeni hesap öncekinin hatırlatma saatini devralmasın. Bir adım başarısız
 * olursa hata fırlar; sahiplik kaydı kaldığı için silme sonraki girişte yeniden denenir.
 */
async function wipeLocalData(): Promise<void> {
  getRepositories(systemClock).localData.wipeAll();
  syncStore.update({ lastSyncedAt: null, rejectedCount: 0 });
  getClientWeatherService().clear();
  await getLocalNotificationService().resetSettings();
}

let accountDeletion: AccountDeletionService | undefined;

/** Hesap silme servisi (T6.5). */
export function getAccountDeletionService(): AccountDeletionService {
  accountDeletion ??= createAccountDeletionService({
    api: getDeleteAccountClient(),
    // Hatırlatmalar da durur: yerel veri silinirken yeniden planlanmasınlar.
    sync: {
      stop: () => {
        getSyncCoordinator().stop();
        getLocalNotificationService().stop();
      },
    },
    localData: {
      wipe: wipeLocalData,
      clearOwner: () => SecureStore.deleteItemAsync(LOCAL_DATA_OWNER_KEY),
    },
    // Oturum kapanınca AuthService `onUserChange` ile durumu `signedOut` yapar. Silme normal
    // çıkışın `beforeSignOut`'undan geçmediği için kurulu hatırlatmalar ve arka plan görevi
    // burada kaldırılır (push belirteci sunucuda kullanıcıyla birlikte silinir).
    session: {
      signOutLocally: async () => {
        await Promise.allSettled([
          getLocalNotificationService().cancelAll(),
          unregisterBackgroundRefresh(),
        ]);
        await getAuthClient().signOut('local');
      },
    },
  });
  return accountDeletion;
}

export { AuthRequestError } from '../../data/api/auth.client';
export type { AuthErrorKind, AuthUser } from '../../data/api/auth.client';
export type { AccountDeletionResult, AccountDeletionService } from './AccountDeletionService';
export type { AuthService, SessionSnapshot, SessionStatus } from './AuthService';
export { OTP_CODE_LENGTH, RESEND_COOLDOWN_SECONDS } from './loginInput';
