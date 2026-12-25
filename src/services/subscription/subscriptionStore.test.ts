import {
  createSubscriptionStore,
  INITIAL_SUBSCRIPTION_SNAPSHOT,
  subscriptionStore,
} from './subscriptionStore';

describe('subscriptionStore', () => {
  it('yükleniyor + ücretsiz planla başlar', () => {
    expect(createSubscriptionStore().getSnapshot()).toEqual(INITIAL_SUBSCRIPTION_SNAPSHOT);
    expect(subscriptionStore.getSnapshot()).toMatchObject({ status: 'loading', plan: 'free' });
  });

  it('değişiklikte yeni durumu abonelere bildirir', () => {
    const store = createSubscriptionStore();
    const listener = jest.fn();
    store.subscribe(listener);

    store.update({ status: 'ready', plan: 'pro' });

    expect(listener).toHaveBeenCalledWith(expect.objectContaining({ plan: 'pro' }));
  });

  it('değer değişmediyse bildirmez ve aynı nesneyi döndürür (useSyncExternalStore için)', () => {
    const store = createSubscriptionStore({ status: 'ready' });
    const listener = jest.fn();
    store.subscribe(listener);
    const before = store.getSnapshot();

    store.update({ status: 'ready', plan: 'free' });

    expect(listener).not.toHaveBeenCalled();
    expect(store.getSnapshot()).toBe(before);
  });

  it('abonelik kaldırılınca bildirim gelmez', () => {
    const store = createSubscriptionStore();
    const listener = jest.fn();
    store.subscribe(listener)();

    store.update({ status: 'unavailable' });

    expect(listener).not.toHaveBeenCalled();
  });
});
