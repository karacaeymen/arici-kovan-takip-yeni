# Giriş kodu gelmiyor

Kullanıcı e-posta adresini yazıyor, ama 6 haneli kod e-postası gelmiyor ya da kod kabul edilmiyor. Giriş Supabase Auth'un e-posta OTP'siyle yapılır (`src/data/api/auth.client.ts`, `signInWithOtp` / `verifyOtp`); bizim Edge Function'ımız araya girmez.

## Belirtiler
- **Sentry:** `feature:auth`, `operation` = `requestCode` ya da `verifyCode`. Yalnızca `unavailable` ve `unknown` türleri gider (`src/services/auth/AuthService.ts`, `REPORTED_KINDS`). Alarm A3, A5.
- **Kullanıcı şikâyeti:** "Kod gelmedi". Yanlış kod, süresi geçmiş kod, geçersiz adres ve sıklık sınırı Sentry'ye **gitmez**; bunlar yalnızca şikâyetle duyulur.

## Hangisi?

| Gördüğün | Muhtemel neden | Ne yap |
|---|---|---|
| Sentry'de `AuthRequestError` kodu `email_address_not_authorized` | Projede kendi SMTP sunucusu yok; Supabase'in deneme sunucusu yalnızca proje ekibine gönderir | Supabase → Authentication → Emails → SMTP Settings'te kendi sağlayıcı (ör. Resend) bağlı mı? (`TODO.md` T1.7 notu.) Yayından önce şart |
| Kod `email_provider_disabled`, `otp_disabled`, `signup_disabled`, `provider_disabled` | Panelde e-postayla giriş ya da yeni kayıt kapalı | Authentication → Providers → Email açık ve "Allow new users to sign up" açık olmalı |
| Kullanıcı "çok sık denediniz" görüyor (`rate_limited`) | Saatlik e-posta sınırı doldu (`over_email_send_rate_limit`) | Authentication → Rate Limits'te e-posta sınırı; kendi SMTP'si bağlıyken artırılabilir. Tek kullanıcıysa birkaç dakika bekletmek yeter |
| Hata yok, e-posta yine de gelmiyor | SMTP sağlayıcısı gönderiyor ama e-posta spam'e düşüyor ya da sağlayıcı reddediyor | Sağlayıcının panelinde gönderim günlüğü: teslim edildi mi, geri döndü mü? Alan adı doğrulaması (SPF/DKIM) eksik olabilir. Kullanıcıya spam klasörünü sor |
| E-posta geliyor ama kod yok ya da bağlantı var | E-posta şablonu `{{ .Token }}` içermiyor | Authentication → Emails'te "Confirm signup" ve "Magic Link" şablonları `supabase/templates/login-code.html` ile aynı olmalı |
| "Kod yanlış" (`invalid_code`) ama kullanıcı doğru yazdığını söylüyor | Kodun süresi geçti ya da ikinci kod istendi, eski kod geçersiz | Panelde OTP süresine ve uzunluğuna bak (6 hane; yerelde süre 1 saat). Kullanıcı en son gelen kodu yazmalı |
| `network` | Telefonda internet yok | Beklenen durum |

## İlk 15 dakika
1. Kendi adresinle prod uygulamasında kod iste. Geliyorsa sorun tek kullanıcıya özgüdür (spam, yanlış adres).
2. Gelmiyorsa Supabase → Logs → Auth'ta son isteklerde hata mesajına bak (adresleri bir yere kopyalama).
3. SMTP sağlayıcısının durum sayfasına ve gönderim günlüğüne bak.
4. Panel ayarı değiştiyse (şablon, sağlayıcı, sınır) geri al. Bu ayarlar `supabase/config.toml`'da yalnızca yerel içindir; dev/prod panelden yönetilir.

## Kapanış
- Kendi adresine kod geldi ve girişle oturum açıldı.
- Sentry'de `feature:auth` yeni olay yok.
- Kullanıcıya dönüş yapıldı (kişisel bilgisi issue'ya yazılmadan).
