import { withServiceErrors } from '../../lib/observability/withServiceErrors';

// Ücretsiz kullanıcının kovan sınırı (TODO.md T6.2). İstemcideki kontrol kullanıcıya erken haber
// vermek içindir; asıl sınır sunucudadır (`hives_enforce_quota` tetikleyicisi, sync/push'ta
// `quota_exceeded`). İki taraf aynı kuralı izler: Pro olmayan kullanıcının etkin kovanları
// (silinmemiş ve durumu `active`) sınırı geçemez; var olan kovanlar her zaman düzenlenebilir.
//
// Sınır K1 kararına bağlıdır ve verilene kadar KAPALIDIR (`freeHiveLimit: null`). "Pro mu" bilgisi
// abonelik servisinden (T6.1) gelir; bu servis onu yalnızca parametre olarak alır.

/** K1 kararı verilene kadar sınır yok. Karar verilince sunucudaki `quota_settings` ile aynı olmalı. */
export const DEFAULT_FREE_HIVE_LIMIT: number | null = null;

export interface HiveQuota {
  /** Sınır yoksa (kapalı ya da Pro) `null`. */
  limit: number | null;
  /** Kullanıcının etkin kovan sayısı. */
  used: number;
  /** Eklenebilecek kovan sayısı; sınır yoksa `null`. */
  remaining: number | null;
  /** Yeni bir etkin kovan eklenebilir mi? */
  canAdd: boolean;
  isPro: boolean;
}

export interface QuotaLimitServiceDeps {
  /** Kullanıcının bütün işletmelerindeki etkin kovan sayısı. */
  countActiveHives: () => number | Promise<number>;
  /** Kullanıcının geçerli bir Pro hakkı var mı (T6.1)? */
  isPro: () => boolean | Promise<boolean>;
  /** Ücretsiz kullanıcının en fazla etkin kovanı; `null` sınırı kapatır. */
  freeHiveLimit?: number | null;
}

export interface QuotaLimitService {
  getHiveQuota(): Promise<HiveQuota>;
  /** `count` kadar yeni etkin kovan (ör. toplu ekleme) sınıra sığar mı? */
  canAddHives(count?: number): Promise<boolean>;
}

/** Saf hesap: test ve ekranlar için ayrıca kullanılabilir. */
export function computeHiveQuota(input: {
  used: number;
  isPro: boolean;
  freeHiveLimit: number | null;
}): HiveQuota {
  const { used, isPro, freeHiveLimit } = input;
  if (isPro || freeHiveLimit === null) {
    return { limit: null, used, remaining: null, canAdd: true, isPro };
  }
  const remaining = Math.max(0, freeHiveLimit - used);
  return { limit: freeHiveLimit, used, remaining, canAdd: remaining > 0, isPro };
}

export function createQuotaLimitService(deps: QuotaLimitServiceDeps): QuotaLimitService {
  const freeHiveLimit =
    deps.freeHiveLimit === undefined ? DEFAULT_FREE_HIVE_LIMIT : deps.freeHiveLimit;
  if (freeHiveLimit !== null && (!Number.isInteger(freeHiveLimit) || freeHiveLimit < 1)) {
    throw new Error(`Geçersiz kovan sınırı: ${freeHiveLimit}`);
  }

  async function getHiveQuota(): Promise<HiveQuota> {
    // Sınır kapalıysa abonelik durumu sorulmaz: mağazaya ulaşılamasa da kovan eklemek engellenmez.
    if (freeHiveLimit === null) {
      return computeHiveQuota({ used: await deps.countActiveHives(), isPro: false, freeHiveLimit });
    }
    const [used, isPro] = await Promise.all([deps.countActiveHives(), deps.isPro()]);
    return computeHiveQuota({ used, isPro, freeHiveLimit });
  }

  return withServiceErrors<QuotaLimitService>(
    {
      getHiveQuota,
      async canAddHives(count = 1) {
        const quota = await getHiveQuota();
        return quota.remaining === null || quota.remaining >= count;
      },
    },
    { feature: 'subscription' },
  );
}
