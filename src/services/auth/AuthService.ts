import { type AuthClient, AuthRequestError, type AuthUser } from '../../data/api/auth.client';
import { reportError } from '../../lib/observability/report';

import { normalizeEmail, normalizeOtpCode } from './loginInput';

// Oturum yönetimi (TODO.md T1.7): kod gönderme, doğrulama, çıkış ve oturum durumu. Arayüz
// durumu `getSnapshot`/`subscribe` ile okur (`useSession`); Supabase'i bilmez.
// Oturum açılınca senkron başlar, kapanınca durur (T1.6). Telefona en son hangi hesabın verisinin
// indiği saklanır; başka bir hesapla giriş yapılırsa yerel veri, oturum açık sayılmadan önce silinir.

/** `loading`: güvenli depodaki oturum henüz okunmadı. */
export type SessionStatus = 'loading' | 'signedIn' | 'signedOut';

export interface SessionSnapshot {
  status: SessionStatus;
  user: AuthUser | null;
}

export interface AuthServiceDeps {
  client: Pick<
    AuthClient,
    'sendCode' | 'verifyCode' | 'signOut' | 'onUserChange' | 'setAutoRefresh'
  >;
  /** Senkron motoru (`getSyncCoordinator()`). */
  sync: { start(): void; stop(): void };
  /** Uygulamanın ön/arka plan durumu (React Native `AppState`). */
  appState: {
    currentState?: string | null;
    addEventListener(type: 'change', listener: (state: string) => void): { remove(): void };
  };
  /** Telefondaki kullanıcı verisi ve hangi hesaba ait olduğu. */
  localData: {
    getOwner(): Promise<string | null>;
    setOwner(userId: string): Promise<void>;
    /** Önceki hesabın kayıtlarını, bekleyen değişikliklerini ve senkron imlecini siler. */
    wipe(): void | Promise<void>;
  };
  /**
   * Çıkıştan önce, oturum hâlâ açıkken çalışır (ör. push belirtecini silmek, T5.5). Hata fırlatsa
   * da çıkış yapılır.
   */
  beforeSignOut?: () => Promise<void>;
}

/** Kullanıcı hatası olmayan, sunucu ayarı ya da beklenmeyen durumları Sentry'ye bildirir. */
const REPORTED_KINDS = new Set(['unavailable', 'unknown']);

export function createAuthService({
  client,
  sync,
  appState,
  localData,
  beforeSignOut,
}: AuthServiceDeps) {
  let snapshot: SessionSnapshot = { status: 'loading', user: null };
  const listeners = new Set<(snapshot: SessionSnapshot) => void>();
  let started = false;
  /** En son istenen oturum değişikliği; eskisi yerel veri hazırlanırken geçersiz kalır. */
  let latestChange = 0;
  /** Bu çalıştırmada yerel verinin sahibi olduğu doğrulanan hesap. */
  let confirmedOwner: string | null = null;
  let pendingOwner: { userId: string; done: Promise<void> } | undefined;

  /** Yerel veri başka hesaba aitse siler, sonra sahibi kaydeder. Aynı hesap için tek seferde çalışır. */
  const claimLocalData = (userId: string): Promise<void> => {
    if (confirmedOwner === userId) return Promise.resolve();
    if (pendingOwner?.userId === userId) return pendingOwner.done;
    const done = (async () => {
      const owner = await localData.getOwner();
      if (owner !== null && owner !== userId) await localData.wipe();
      // Önce silme, sonra kayıt: silme yarıda kalırsa bir sonraki girişte yeniden denenir.
      if (owner !== userId) await localData.setOwner(userId);
      confirmedOwner = userId;
    })();
    const pending = { userId, done };
    const clear = () => {
      if (pendingOwner === pending) pendingOwner = undefined;
    };
    pendingOwner = pending;
    done.then(clear, clear);
    return done;
  };

  const setUser = (user: AuthUser | null) => {
    const status: SessionStatus = user ? 'signedIn' : 'signedOut';
    if (snapshot.status === status && snapshot.user?.id === user?.id) return;
    snapshot = { status, user };
    listeners.forEach((listener) => listener(snapshot));
    if (user) sync.start();
    else sync.stop();
  };

  /**
   * Oturum değişikliğini uygular. Giriş, yerel veri bu hesaba hazırlanana kadar bekletilir;
   * hazırlık başarısız olursa oturum kapatılır ve hata fırlatılır (başka hesabın verisi gösterilmez).
   */
  const changeUser = async (user: AuthUser | null): Promise<void> => {
    const change = ++latestChange;
    if (!user) return setUser(null);
    try {
      await claimLocalData(user.id);
    } catch (error) {
      if (change === latestChange) {
        setUser(null);
        await client.signOut().catch(() => {});
      }
      throw error;
    }
    if (change === latestChange) setUser(user);
  };

  const withReporting = async <T>(operation: string, run: () => Promise<T>): Promise<T> => {
    try {
      return await run();
    } catch (error) {
      const failure =
        error instanceof AuthRequestError ? error : new AuthRequestError('unknown', String(error));
      if (REPORTED_KINDS.has(failure.kind)) {
        reportError(error, { layer: 'service', feature: 'auth', operation });
      }
      throw failure;
    }
  };

  return {
    getSnapshot: (): SessionSnapshot => snapshot,

    subscribe(listener: (snapshot: SessionSnapshot) => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    /** Depodaki oturumu okur ve değişiklikleri dinlemeye başlar. İkinci çağrı bir şey yapmaz. */
    start(): void {
      if (started) return;
      started = true;
      client.onUserChange((user) => {
        changeUser(user).catch((error: unknown) =>
          reportError(error, { layer: 'service', feature: 'auth', operation: 'claimLocalData' }),
        );
      });
      client.setAutoRefresh((appState.currentState ?? 'active') === 'active');
      appState.addEventListener('change', (state) => client.setAutoRefresh(state === 'active'));
    },

    /** Adresi doğrular ve e-postayla kod gönderir. Kodu doğrularken kullanılacak adresi döndürür. */
    requestCode(input: string): Promise<string> {
      return withReporting('requestCode', async () => {
        const email = normalizeEmail(input);
        if (!email) throw new AuthRequestError('invalid_email', 'Geçersiz e-posta adresi');
        await client.sendCode(email);
        return email;
      });
    },

    /** Kodu doğrular ve oturumu açar. */
    verifyCode(email: string, input: string): Promise<AuthUser> {
      return withReporting('verifyCode', async () => {
        const code = normalizeOtpCode(input);
        if (!code) throw new AuthRequestError('invalid_code', 'Kod 6 haneli olmalı');
        const user = await client.verifyCode(email, code);
        await changeUser(user);
        return user;
      });
    },

    signOut(): Promise<void> {
      return withReporting('signOut', async () => {
        await beforeSignOut?.().catch(() => {});
        await client.signOut();
        await changeUser(null);
      });
    },
  };
}

export type AuthService = ReturnType<typeof createAuthService>;
