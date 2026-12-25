import { createLogger, type Logger } from '../../_shared/observability/logger.ts';
import {
  type AccountRepository,
  createAccountRepository,
} from '../repositories/account.repository.ts';

/**
 * - `deleted`: hesap ve ona bağlı tüm veri silindi.
 * - `unauthorized`: belirteç Auth sunucusunda geçerli değil ya da başka bir kullanıcıya ait.
 */
export type AccountDeletionOutcome = { kind: 'deleted' } | { kind: 'unauthorized' };

/** İsteği yapan kullanıcı: JWT'deki kimlik ve `Authorization` başlığı (route `requireUser`'dan verir). */
export interface DeletionRequester {
  userId: string;
  authorization: string;
}

export interface AccountDeletionService {
  deleteAccount(user: DeletionRequester): Promise<AccountDeletionOutcome>;
}

export interface AccountDeletionDeps {
  accounts: AccountRepository;
  logger: Logger;
}

/**
 * Hesap silme (TODO.md T6.5, KVKK). Ağ geçidi JWT imzasını doğrular; yine de silme geri alınamaz
 * olduğu için belirteç burada bir kez daha Auth sunucusuna sorulur ve yalnızca belirtecin sahibi
 * silinir. Kullanıcının bütün kayıtları (işletme, arılık, kovan, denetim… ve ileride push
 * token'ları) veritabanında `on delete cascade` ile kullanıcıyla birlikte gider.
 *
 * Abonelik (T6.1, RevenueCat) henüz yok; geldiğinde mağaza aboneliği burada iptal edilmez
 * (App Store / Google Play'de kullanıcı iptal eder), RevenueCat kaydı ayrıca silinir.
 */
export function createAccountDeletionService({
  accounts,
  logger,
}: AccountDeletionDeps): AccountDeletionService {
  return {
    async deleteAccount(user) {
      const accessToken = user.authorization.replace(/^Bearer\s+/i, '');
      const verifiedId = await accounts.findUserId(accessToken);
      if (verifiedId === null || verifiedId !== user.userId) {
        logger.warn('account_deletion_unauthorized', { tokenMatched: verifiedId !== null });
        return { kind: 'unauthorized' };
      }
      const existed = await accounts.deleteUser(verifiedId);
      logger.info('account_deleted', { existed });
      return { kind: 'deleted' };
    },
  };
}

export function createDefaultAccountDeletionService(): AccountDeletionService {
  return createAccountDeletionService({
    accounts: createAccountRepository(),
    logger: createLogger({ function: 'delete-account', route: 'POST /delete-account' }),
  });
}
