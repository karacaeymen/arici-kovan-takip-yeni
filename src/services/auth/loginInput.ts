// Girişte kullanıcının yazdıkları (TODO.md T1.7): e-posta adresi ve e-postayla gelen kod.
// Kullanıcı adresi ` Ali@Ornek.com ` gibi yazabilir; sunucuya `ali@ornek.com` gider.

/** Basit kontrol: boşluksuz, tek `@`, alan adında nokta ve en az iki harfli uzantı. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Adresi baştaki/sondaki boşlukları atıp küçük harfe çevirir; geçersizse `null`. */
export function normalizeEmail(input: string): string | null {
  const email = input.trim().toLowerCase();
  return EMAIL.test(email) ? email : null;
}

/** Doğrulama kodu: tam 6 rakam (boşluklar yok sayılır). Supabase'de `otp_length` 6 olmalı. */
export const OTP_CODE_LENGTH = 6;

/** Aynı adrese yeni kod istemeden önce beklenecek süre (Supabase'in e-posta sıklık sınırıyla uyumlu). */
export const RESEND_COOLDOWN_SECONDS = 60;

export function normalizeOtpCode(input: string): string | null {
  const digits = input.replace(/\s/g, '');
  return /^\d+$/.test(digits) && digits.length === OTP_CODE_LENGTH ? digits : null;
}
