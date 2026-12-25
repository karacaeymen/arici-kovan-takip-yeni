import { bindSubscriptionToSession } from './subscriptionSession';

type Snapshot = { status: 'loading' | 'signedIn' | 'signedOut'; user: { id: string } | null };

function fakeSession(initial: Snapshot) {
  let snapshot = initial;
  const listeners = new Set<() => void>();
  return {
    getSnapshot: () => snapshot,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    set(next: Snapshot) {
      snapshot = next;
      listeners.forEach((l) => l());
    },
  };
}

const signedIn = (id: string): Snapshot => ({ status: 'signedIn', user: { id } });
const signedOut: Snapshot = { status: 'signedOut', user: null };
const flush = () => new Promise((resolve) => setImmediate(resolve));

function fakeSubscription() {
  const calls: string[] = [];
  return {
    calls,
    start: jest.fn(async (id: string | null) => {
      calls.push(`start:${id}`);
    }),
    identify: jest.fn(async (id: string) => {
      calls.push(`identify:${id}`);
    }),
    reset: jest.fn(async () => {
      calls.push('reset');
    }),
  };
}

describe('bindSubscriptionToSession', () => {
  it('oturum yüklenirken bir şey yapmaz; giriş varsa kullanıcı kimliğiyle başlar', async () => {
    const session = fakeSession({ status: 'loading', user: null });
    const subscription = fakeSubscription();
    bindSubscriptionToSession(subscription, session);
    await flush();
    expect(subscription.calls).toEqual([]);

    session.set(signedIn('user-1'));
    await flush();

    expect(subscription.calls).toEqual(['start:user-1']);
  });

  it('çıkışta sıfırlar, başka hesapla girişte o hesaba bağlar; sırayla uygular', async () => {
    const session = fakeSession(signedIn('user-1'));
    const subscription = fakeSubscription();
    bindSubscriptionToSession(subscription, session);

    session.set(signedOut);
    session.set(signedIn('user-2'));
    session.set(signedIn('user-2'));
    await flush();

    expect(subscription.calls).toEqual(['start:user-1', 'reset', 'identify:user-2']);
  });

  it('hiç giriş yapılmadan çıkış durumunda SDK kurulmaz', async () => {
    const session = fakeSession(signedOut);
    const subscription = fakeSubscription();
    bindSubscriptionToSession(subscription, session);
    await flush();

    expect(subscription.calls).toEqual([]);
  });

  it('bir adım hata verse de sonrakiler uygulanır', async () => {
    const session = fakeSession(signedIn('user-1'));
    const subscription = fakeSubscription();
    subscription.start.mockRejectedValueOnce(new Error('mağaza yok'));
    bindSubscriptionToSession(subscription, session);

    session.set(signedOut);
    await flush();

    expect(subscription.reset).toHaveBeenCalledTimes(1);
  });

  it('izleme bırakılınca değişiklik uygulanmaz', async () => {
    const session = fakeSession(signedIn('user-1'));
    const subscription = fakeSubscription();
    const stop = bindSubscriptionToSession(subscription, session);

    stop();
    session.set(signedOut);
    await flush();

    expect(subscription.reset).not.toHaveBeenCalled();
  });
});
