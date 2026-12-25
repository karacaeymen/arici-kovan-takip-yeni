import { createFixedClock } from '../../lib/clock';

import type {
  CustomerInfoListener,
  PurchasesCustomerInfo,
  PurchasesGateway,
  PurchasesPackage,
} from './purchases';
import { createSubscriptionService, PRO_ENTITLEMENT_ID } from './SubscriptionService';
import { createSubscriptionStore } from './subscriptionStore';

jest.mock('../../lib/observability/report', () => ({ reportError: jest.fn() }));

const NOW = '2026-12-25T10:00:00Z';

function info(pro?: { expires?: string | null; willRenew?: boolean }): PurchasesCustomerInfo {
  return {
    entitlements: {
      active:
        pro === undefined
          ? {}
          : {
              [PRO_ENTITLEMENT_ID]: {
                identifier: PRO_ENTITLEMENT_ID,
                isActive: true,
                willRenew: pro.willRenew ?? true,
                expirationDate: pro.expires === undefined ? '2027-01-25T10:00:00Z' : pro.expires,
                productIdentifier: 'pro_monthly',
              },
            },
    },
    managementURL: 'https://apps.apple.com/account/subscriptions',
  };
}

const monthly: PurchasesPackage = {
  identifier: '$rc_monthly',
  packageType: 'MONTHLY',
  product: { identifier: 'pro_monthly', priceString: '₺49,99', price: 49.99, currencyCode: 'TRY' },
};
const custom: PurchasesPackage = {
  identifier: 'deneme',
  packageType: 'CUSTOM',
  product: { identifier: 'pro_x', priceString: '₺1', price: 1, currencyCode: 'TRY' },
};

function fakeSdk(initial = info()) {
  let listener: CustomerInfoListener | undefined;
  let configured = false;
  const sdk = {
    configure: jest.fn(() => {
      configured = true;
    }),
    isConfigured: jest.fn(async () => configured),
    isAnonymous: jest.fn(async (): Promise<boolean> => false),
    logIn: jest.fn(async () => ({ customerInfo: initial })),
    logOut: jest.fn(async () => info()),
    getCustomerInfo: jest.fn(async () => initial),
    addCustomerInfoUpdateListener: jest.fn((l: CustomerInfoListener) => {
      listener = l;
    }),
    removeCustomerInfoUpdateListener: jest.fn(() => true),
    getOfferings: jest.fn(async () => ({
      current: { identifier: 'default', availablePackages: [monthly, custom] },
    })),
    purchasePackage: jest.fn(async () => ({ customerInfo: info({}) })),
    restorePurchases: jest.fn(async () => info({})),
  } satisfies PurchasesGateway;
  return { sdk, push: (next: PurchasesCustomerInfo) => listener?.(next) };
}

function setup(options: { sdk?: PurchasesGateway | null; apiKey?: string | null } = {}) {
  const store = createSubscriptionStore();
  const clock = createFixedClock(NOW);
  const fake = fakeSdk();
  const purchases = options.sdk === undefined ? fake.sdk : options.sdk;
  const service = createSubscriptionService({
    purchases,
    apiKey: options.apiKey === undefined ? 'appl_test' : options.apiKey,
    store,
    clock,
  });
  return { service, store, clock, ...fake };
}

describe('SubscriptionService — satın alma yokken', () => {
  it.each([
    ['SDK yok', { sdk: null }],
    ['anahtar yok', { apiKey: null }],
    ['anahtar boş', { apiKey: '' }],
  ])('%s: ücretsiz planla çalışır, hiçbir şey fırlatmaz', async (_, options) => {
    const { service, sdk } = setup(options);

    await service.start('user-1');
    await service.identify('user-1');
    await service.refresh();

    expect(service.getSnapshot()).toMatchObject({ status: 'unavailable', plan: 'free' });
    expect(service.isAvailable()).toBe(false);
    expect(service.isPro()).toBe(false);
    expect(await service.getPackages()).toEqual([]);
    expect(await service.purchase('$rc_monthly')).toBe('unavailable');
    expect(await service.restore()).toBe('unavailable');
    await expect(service.reset()).resolves.toBeUndefined();
    expect(sdk.configure).not.toHaveBeenCalled();
  });
});

describe('SubscriptionService — durum', () => {
  it('kullanıcının kimliğiyle bir kez kurulur ve ilk durumu okur', async () => {
    const { service, sdk } = setup();

    await service.start('user-1');
    await service.start('user-1');

    expect(sdk.configure).toHaveBeenCalledTimes(1);
    expect(sdk.configure).toHaveBeenCalledWith({ apiKey: 'appl_test', appUserID: 'user-1' });
    expect(service.getSnapshot()).toMatchObject({ status: 'ready', plan: 'free' });
    expect(service.isAvailable()).toBe(true);
  });

  it('mağazadan gelen değişikliği tek kaynağa yazar ve abonelere bildirir', async () => {
    const { service, push } = setup();
    await service.start(null);
    const listener = jest.fn();
    service.subscribe(listener);

    push(info({ expires: '2027-02-01T00:00:00Z', willRenew: false }));

    expect(listener).toHaveBeenCalledTimes(1);
    expect(service.isPro()).toBe(true);
    expect(service.getSnapshot()).toMatchObject({
      plan: 'pro',
      expiresAt: '2027-02-01T00:00:00Z',
      willRenew: false,
      managementUrl: 'https://apps.apple.com/account/subscriptions',
    });
  });

  it('ömür boyu yetki (bitiş yok) Pro sayılır', async () => {
    const { service, push } = setup();
    await service.start(null);

    push(info({ expires: null }));

    expect(service.isPro()).toBe(true);
  });

  it('süresi geçmiş yetki (çevrimdışı önbellek) Pro sayılmaz; saat ilerleyince de düşer', async () => {
    const { service, push, clock } = setup();
    await service.start(null);

    push(info({ expires: '2026-12-01T00:00:00Z' }));
    expect(service.getSnapshot().plan).toBe('free');

    push(info({ expires: '2026-12-26T00:00:00Z' }));
    expect(service.isPro()).toBe(true);
    clock.advance(2 * 24 * 60 * 60 * 1000);
    expect(service.isPro()).toBe(false);
  });

  it('okuma başarısızsa durum error olur, son plan korunur ve hata fırlar', async () => {
    const { service, sdk, push } = setup();
    await service.start(null);
    push(info({}));
    sdk.getCustomerInfo.mockRejectedValueOnce(new Error('ağ yok'));

    await expect(service.refresh()).rejects.toThrow('ağ yok');

    expect(service.getSnapshot()).toMatchObject({ status: 'error', plan: 'pro' });
  });

  it('girişte hesaba bağlanır; çıkışta anonime döner ve ücretsize iner', async () => {
    const { service, sdk } = setup();
    sdk.logIn.mockResolvedValueOnce({ customerInfo: info({}) });
    await service.start(null);

    await service.identify('user-2');
    expect(sdk.logIn).toHaveBeenCalledWith('user-2');
    expect(service.isPro()).toBe(true);

    await service.reset();
    expect(sdk.logOut).toHaveBeenCalled();
    expect(service.isPro()).toBe(false);
  });

  it('zaten anonimse çıkışta logOut çağrılmaz (SDK hata verirdi)', async () => {
    const { service, sdk } = setup();
    sdk.isAnonymous.mockResolvedValueOnce(true);
    await service.start(null);

    await service.reset();

    expect(sdk.logOut).not.toHaveBeenCalled();
    expect(service.getSnapshot().plan).toBe('free');
  });

  it('durdurulunca mağaza dinleyicisi kaldırılır', async () => {
    const { service, sdk } = setup();
    await service.start(null);

    service.stop();

    expect(sdk.removeCustomerInfoUpdateListener).toHaveBeenCalledTimes(1);
  });
});

describe('SubscriptionService — satın alma', () => {
  it('paketleri mağazanın fiyat metniyle döndürür', async () => {
    const { service } = setup();

    expect(await service.getPackages()).toEqual([
      {
        id: '$rc_monthly',
        period: 'monthly',
        productId: 'pro_monthly',
        priceText: '₺49,99',
        price: 49.99,
        currencyCode: 'TRY',
      },
      expect.objectContaining({ id: 'deneme', period: 'other' }),
    ]);
  });

  it('satın alınca Pro olur', async () => {
    const { service, sdk } = setup();
    await service.start(null);
    await service.getPackages();

    expect(await service.purchase('$rc_monthly')).toBe('purchased');
    expect(sdk.purchasePackage).toHaveBeenCalledWith(monthly);
    expect(service.isPro()).toBe(true);
  });

  it('paket listesi alınmadıysa ya da paket yoksa not_found döner', async () => {
    const { service, sdk } = setup();

    expect(await service.purchase('$rc_monthly')).toBe('not_found');
    await service.getPackages();
    expect(await service.purchase('yok')).toBe('not_found');
    expect(sdk.purchasePackage).not.toHaveBeenCalled();
  });

  it.each([
    ['kullanıcı vazgeçti', { userCancelled: true }, 'cancelled'],
    ['vazgeçme kodu', { code: '1' }, 'cancelled'],
    ['ödeme onay bekliyor', { code: '20' }, 'pending'],
  ])('%s: hata fırlatmaz, sonuç döner', async (_, error, outcome) => {
    const { service, sdk } = setup();
    await service.getPackages();
    sdk.purchasePackage.mockRejectedValueOnce(Object.assign(new Error('x'), error));

    expect(await service.purchase('$rc_monthly')).toBe(outcome);
  });

  it('satın alma tamamlandı ama yetki henüz yoksa pending döner', async () => {
    const { service, sdk } = setup();
    await service.getPackages();
    sdk.purchasePackage.mockResolvedValueOnce({ customerInfo: info() });

    expect(await service.purchase('$rc_monthly')).toBe('pending');
  });

  it('beklenmeyen satın alma hatası fırlar', async () => {
    const { service, sdk } = setup();
    await service.getPackages();
    sdk.purchasePackage.mockRejectedValueOnce(Object.assign(new Error('mağaza'), { code: '2' }));

    await expect(service.purchase('$rc_monthly')).rejects.toThrow('mağaza');
  });

  it('geri yükleme: Pro bulunursa restored, bulunmazsa nothing_to_restore', async () => {
    const { service, sdk } = setup();

    expect(await service.restore()).toBe('restored');
    sdk.restorePurchases.mockResolvedValueOnce(info());
    expect(await service.restore()).toBe('nothing_to_restore');
  });
});
