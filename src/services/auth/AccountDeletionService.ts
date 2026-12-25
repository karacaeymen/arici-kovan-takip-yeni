import type { DeleteAccountClient } from '../../data/api/delete-account.client';
import { reportError } from '../../lib/observability/report';
import { withServiceErrors } from '../../lib/observability/withServiceErrors';

// Hesap silme (TODO.md T6.5, KVKK). Hesap ve sunucudaki bütün veri `delete-account` Edge
// Function'ında silinir; bu servis ardından telefondaki kayıtları, gönderilmemiş değişiklikleri,
// senkron imlecini ve oturumu temizler. Arayüz (onay ekranı) bu servisi çağırır; Supabase'i bilmez.

export interface AccountDeletionDeps {
  api: Pick<DeleteAccountClient, 'deleteAccount'>;
  /** Senkron motoru: yerel veri silinirken yeni bir tur başlamasın diye önce durdurulur. */
  sync: { stop(): void };
  localData: {
    /** Kullanıcının bütün yerel tablolarını (outbox ve senkron imleci dahil) siler. */
    wipe(): void | Promise<void>;
    /** Telefondaki verinin hangi hesaba ait olduğu kaydını siler (`auth.localDataOwner`). */
    clearOwner(): Promise<void>;
  };
  /** Telefondaki oturumu kapatır. Sunucuda kullanıcı artık olmadığından yalnızca yerelde. */
  session: { signOutLocally(): Promise<void> };
}

export interface AccountDeletionResult {
  /**
   * Yerel veri silindi mi. `false` ise sahiplik kaydı bırakılır: telefonda bir sonraki girişte
   * hesap farklı olduğundan veri yine silinir (T1.7 eki), yani silme kendiliğinden tamamlanır.
   */
  localDataCleared: boolean;
}

export function createAccountDeletionService({
  api,
  sync,
  localData,
  session,
}: AccountDeletionDeps) {
  return withServiceErrors(
    {
      /**
       * Hesabı kalıcı olarak siler. Sunucu silmeyi onaylamazsa (bağlantı yok, oturum geçersiz…)
       * hata fırlatılır ve telefondaki hiçbir şey değişmez; kullanıcı yeniden deneyebilir.
       */
      async deleteAccount(): Promise<AccountDeletionResult> {
        await api.deleteAccount();
        sync.stop();
        let localDataCleared = false;
        try {
          await localData.wipe();
          // Önce silme, sonra kayıt: silme yarıda kalırsa sahiplik kaydı sonraki girişte yeniden sildirir.
          await localData.clearOwner();
          localDataCleared = true;
        } catch (error) {
          reportError(error, { layer: 'service', feature: 'auth', operation: 'wipeLocalData' });
        }
        await session.signOutLocally();
        return { localDataCleared };
      },
    },
    { feature: 'auth' },
  );
}

export type AccountDeletionService = ReturnType<typeof createAccountDeletionService>;
