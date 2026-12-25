import { computeHiveQuota, createQuotaLimitService } from './QuotaLimitService';

describe('computeHiveQuota', () => {
  it('sınır kapalıyken her zaman eklenebilir', () => {
    expect(computeHiveQuota({ used: 40, isPro: false, freeHiveLimit: null })).toEqual({
      limit: null,
      used: 40,
      remaining: null,
      canAdd: true,
      isPro: false,
    });
  });

  it('Pro kullanıcıda sınır yok', () => {
    expect(computeHiveQuota({ used: 9, isPro: true, freeHiveLimit: 5 })).toMatchObject({
      limit: null,
      canAdd: true,
    });
  });

  it('ücretsiz kullanıcı sınıra kadar ekler', () => {
    expect(computeHiveQuota({ used: 4, isPro: false, freeHiveLimit: 5 })).toMatchObject({
      limit: 5,
      remaining: 1,
      canAdd: true,
    });
    expect(computeHiveQuota({ used: 5, isPro: false, freeHiveLimit: 5 })).toMatchObject({
      remaining: 0,
      canAdd: false,
    });
  });

  it('sınırı önceden aşmış kullanıcıda kalan 0 olur, eksiye düşmez', () => {
    expect(computeHiveQuota({ used: 8, isPro: false, freeHiveLimit: 5 })).toMatchObject({
      remaining: 0,
      canAdd: false,
    });
  });
});

describe('createQuotaLimitService', () => {
  it('varsayılan olarak sınır kapalıdır ve abonelik durumunu sormaz', async () => {
    const isPro = jest.fn(() => false);
    const service = createQuotaLimitService({ countActiveHives: () => 12, isPro });

    await expect(service.getHiveQuota()).resolves.toMatchObject({ limit: null, canAdd: true });
    await expect(service.canAddHives(50)).resolves.toBe(true);
    expect(isPro).not.toHaveBeenCalled();
  });

  it('sınır açıkken Pro bilgisini kullanır', async () => {
    let pro = false;
    const service = createQuotaLimitService({
      countActiveHives: () => Promise.resolve(5),
      isPro: () => Promise.resolve(pro),
      freeHiveLimit: 5,
    });

    await expect(service.canAddHives()).resolves.toBe(false);
    pro = true;
    await expect(service.canAddHives()).resolves.toBe(true);
  });

  it('toplu eklemede kalan yeri sayar', async () => {
    const service = createQuotaLimitService({
      countActiveHives: () => 2,
      isPro: () => false,
      freeHiveLimit: 5,
    });

    await expect(service.canAddHives(3)).resolves.toBe(true);
    await expect(service.canAddHives(4)).resolves.toBe(false);
  });

  it('geçersiz sınırı reddeder', () => {
    expect(() =>
      createQuotaLimitService({ countActiveHives: () => 0, isPro: () => false, freeHiveLimit: 0 }),
    ).toThrow('Geçersiz kovan sınırı');
  });
});
