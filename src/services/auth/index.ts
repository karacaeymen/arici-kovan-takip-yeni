import * as SecureStore from 'expo-secure-store';
import { AppState } from 'react-native';

import { getAuthClient } from '../../data/api/auth.client';
import { getRepositories } from '../../data/repositories';
import { systemClock } from '../../lib/clock';
import { getSyncCoordinator, syncStore } from '../sync';

import { type AuthService, createAuthService } from './AuthService';

// Oturum servisinin gerçek bağımlılıklarla kurulduğu tek yer (TODO.md T1.7).

/** Telefondaki yerel verinin hangi hesaba ait olduğu (güvenli depoda; çıkışta silinmez). */
export const LOCAL_DATA_OWNER_KEY = 'auth.localDataOwner';

let service: AuthService | undefined;

export function getAuthService(): AuthService {
  service ??= createAuthService({
    client: getAuthClient(),
    // Senkron motoru ilk girişte kurulur; oturum yokken veritabanı/istemci açılmaz.
    sync: {
      start: () => getSyncCoordinator().start(),
      stop: () => getSyncCoordinator().stop(),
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
  });
  return service;
}

export { AuthRequestError } from '../../data/api/auth.client';
export type { AuthErrorKind, AuthUser } from '../../data/api/auth.client';
export type { AuthService, SessionSnapshot, SessionStatus } from './AuthService';
export { formatPhoneNumber } from '../../lib/format';
export { OTP_CODE_LENGTH, RESEND_COOLDOWN_SECONDS } from './phoneNumber';
