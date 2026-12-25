// Abonelik servisini oturuma bağlar (TODO.md T6.1). Satın almalar hesaba bağlı kalsın ve
// webhook (T6.2) hakkı doğru kullanıcıya yazsın diye RevenueCat'e Supabase kullanıcı kimliğiyle
// girilir. Oturum kapanınca (çıkış ya da hesap silme, T6.5) SDK anonim kullanıcıya döner ve plan
// ücretsize iner. Hatalar burada yutulur: servis onları zaten Sentry'ye bildirir; abonelik
// okunamasa da giriş ve çıkış sürmelidir.

interface SessionSource {
  getSnapshot(): { status: 'loading' | 'signedIn' | 'signedOut'; user: { id: string } | null };
  subscribe(listener: () => void): () => void;
}

interface SessionTarget {
  start(appUserId: string | null): Promise<void>;
  identify(userId: string): Promise<void>;
  reset(): Promise<void>;
}

/** Oturumu izler; dönen fonksiyon izlemeyi bırakır. */
export function bindSubscriptionToSession(
  subscription: SessionTarget,
  session: SessionSource,
): () => void {
  let started = false;
  let currentUserId: string | null = null;
  // Değişiklikler sırayla uygulanır: hızlı çıkış-giriş, logIn ile logOut'u yarıştırmasın.
  let queue: Promise<void> = Promise.resolve();
  const enqueue = (run: () => Promise<void>) => {
    queue = queue.then(run).catch(() => {});
  };

  const sync = () => {
    const { status, user } = session.getSnapshot();
    if (status === 'loading') return;
    const userId = status === 'signedIn' ? (user?.id ?? null) : null;
    if (userId === currentUserId) return;
    currentUserId = userId;

    if (userId !== null && !started) {
      started = true;
      enqueue(() => subscription.start(userId));
    } else if (userId !== null) {
      enqueue(() => subscription.identify(userId));
    } else if (started) {
      enqueue(() => subscription.reset());
    }
  };

  const unsubscribe = session.subscribe(sync);
  sync();
  return unsubscribe;
}
