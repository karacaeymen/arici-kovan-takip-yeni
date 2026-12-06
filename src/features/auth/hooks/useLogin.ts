import { useState } from 'react';

import { AuthRequestError, type AuthErrorKind, getAuthService } from '../../../services/auth';

/** Giriş ekranının durumu: yazılan e-posta adresi, gönderim ve hata. */
export function useLogin() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<AuthErrorKind | null>(null);
  const [sending, setSending] = useState(false);

  const changeEmail = (next: string) => {
    setEmail(next);
    setError(null);
  };

  /** Kodu gönderir; başarılıysa doğrulamada kullanılacak adresi, değilse `null` döner. */
  const submit = async (): Promise<string | null> => {
    if (sending) return null;
    setSending(true);
    setError(null);
    try {
      return await getAuthService().requestCode(email);
    } catch (e) {
      setError(e instanceof AuthRequestError ? e.kind : 'unknown');
      return null;
    } finally {
      setSending(false);
    }
  };

  return { email, changeEmail, error, sending, submit };
}
