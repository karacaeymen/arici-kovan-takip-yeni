import { useRef, useState } from 'react';

import { getAccountDeletionService } from '../../../services/auth';

/**
 * Silme hatasının ekrandaki türü:
 * - `offline`: sunucuya ulaşılamadı, internet gerekir.
 * - `session`: oturum sunucuda doğrulanamadı (401), yeniden giriş gerekir.
 * - `failed`: sunucu hatası ya da beklenmeyen hata, yeniden denenebilir.
 * Her durumda telefondaki veri yerinde durur (servis sunucu silmeyi onaylamadan bir şey silmez).
 */
export type DeleteAccountError = 'offline' | 'session' | 'failed';

/** İstemci hataları senkronla aynı `kind` alanını taşır (`network`, `unauthorized`, `server`…). */
function toDeleteAccountError(error: unknown): DeleteAccountError {
  const kind =
    typeof error === 'object' && error !== null ? (error as { kind?: unknown }).kind : undefined;
  if (kind === 'network') return 'offline';
  if (kind === 'unauthorized') return 'session';
  return 'failed';
}

/** Hesap silme ekranının durumu (TODO.md T6.5): silme sürüyor mu, son denemenin hatası. */
export function useDeleteAccount() {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<DeleteAccountError | null>(null);
  const inFlight = useRef(false);

  /**
   * Hesabı siler; başarılıysa `true` döner. Başarıda oturum kapanır ve oturum kapısı
   * (`SessionGate`) giriş ekranına götürür; ekran kapanacağı için `deleting` açık kalır.
   */
  const deleteAccount = async (): Promise<boolean> => {
    if (inFlight.current) return false;
    inFlight.current = true;
    setDeleting(true);
    setError(null);
    try {
      await getAccountDeletionService().deleteAccount();
      return true;
    } catch (e) {
      inFlight.current = false;
      setError(toDeleteAccountError(e));
      setDeleting(false);
      return false;
    }
  };

  return { deleting, error, deleteAccount };
}

export type DeleteAccountView = ReturnType<typeof useDeleteAccount>;
