# Mağaza hazırlığı (TODO.md T7.5)

Bu klasör App Store ve Google Play'e girilecek metinlerin ve formların **taslağıdır**. Hiçbir şey mağazalara gönderilmedi; mağaza panellerine giriş yayın sırasında elle yapılır.

Hazırlandığı gün: 2026-12-25, `main` kodu okunarak. Kod değiştikçe (özellikle hava kartı, takvim, bildirimler, Pro abonelik gelince) bu dosyalar da güncellenir.

| Dosya | İçerik |
|---|---|
| `README.md` | Bu dosya: veri akışı envanteri (iki formun ortak dayanağı) ve açık boşluklar |
| `ios/metadata.tr.md` | App Store adı, alt başlık, tanıtım metni, anahtar kelimeler, açıklama, kategori, yaş derecesi, inceleme notu |
| `ios/app-privacy.md` | App Store Connect → Uygulama Gizliliği cevapları |
| `ios/screenshots.md` | Çekilecek ekran görüntüleri listesi |
| `android/listing.tr.md` | Google Play adı, kısa ve tam açıklama, kategori, içerik derecelendirmesi, hedef kitle, uygulama erişimi |
| `android/data-safety.md` | Play Console → Veri güvenliği cevapları |
| `android/screenshots.md` | Çekilecek ekran görüntüleri ve grafik listesi |

## Kural: yalnızca var olanı anlat

Mağaza metni ve formlar yalnızca `main`'de **çalışan** özelliği anlatır. Bugün olmayanlar (açıklamada geçmez, formda beyan edilmez):

- Hava kartı ve hava uyarıları (sunucu tarafı ve istemci servisi var, ekranı yok: T5.2, T5.6)
- Takvim sekmesi ve "bugünün görevleri" (T4.4–T4.7)
- Hatırlatma bildirimleri ayar ekranı (T5.4) ve push bildirimleriyle gönderilen uyarılar (T5.6)
- Pro abonelik, ücretsiz kovan sınırı ve satın alma (T6.1–T6.3, K1)
- Hukuki metin ekranları (T6.4, K4)

Bunlardan biri `main`'e girince: açıklamaya eklenir, ilgili form satırı yeniden okunur (örneğin abonelik gelince "Satın alma geçmişi" eklenir, bkz. `ios/app-privacy.md` §4).

## Veri akışı envanteri

Kaynak: `docs/SECURITY.md` §1 ve aşağıda adı geçen dosyalar. "Telefondan çıkar" sütunu, verinin uygulama tarafından telefon dışına gönderilip gönderilmediğidir; iki mağaza da "toplanan veri"yi buna göre tanımlar.

| # | Veri | Telefondan çıkar mı, nereye | Neden | Kullanıcıya bağlı mı | Zorunlu mu | Dayanak |
|---|---|---|---|---|---|---|
| 1 | E-posta adresi | Evet → Supabase Auth (Frankfurt). Giriş kodu e-postası bir SMTP sağlayıcısıyla gider | Giriş (parolasız tek kullanımlık kod) | Evet | Evet (hesap için) | `src/features/auth/*`, `TODO.md` T1.7, `supabase/templates/` |
| 2 | Kullanıcı kimliği (Supabase UUID) | Evet → Supabase | Kayıtları hesaba bağlamak, senkron | Evet | Evet | `businesses.owner_id`, RLS migration'ları |
| 3 | İşletme adı, arılık, kovan, kraliçe, denetim, ilaçlama, besleme, bal sağımı, taşıma, görev kayıtları; serbest notlar | Evet → Supabase Postgres (`sync` fonksiyonu) | Uygulamanın asıl işi; telefonlar arası yedek | Evet | Evet (uygulamayı kullanmak için) | `supabase/migrations/20261029*`, `supabase/functions/sync` |
| 4 | Arılık konumu (enlem, boylam; telefondan alınan konum tam konumdur) | Evet → Supabase (kayıtla birlikte) | Arılığın yeri, iklim bölgesi; ileride hava | Evet | **Hayır**: konum boş bırakılabilir ya da elle girilebilir; izin yalnızca uygulama açıkken, açık rıza panelinden sonra | `src/domain/entities/apiary.ts` (`latitude … nullable`), `app.config.ts` (`isIosBackgroundLocationEnabled: false`) |
| 5 | Arılık konumunun 0,1°'ye (~11 km) yuvarlanmış hali | Evet → sunucudan Open-Meteo'ya (hava tahmini). Kullanıcı kimliği, e-posta gönderilmez | Hava tahmini önbelleği | Hayır (Open-Meteo tarafında) | Hayır | `supabase/functions/weather-forecast/services/forecast-cache.service.ts` (`roundToGrid`) |
| 6 | İçerik geri bildirimi (kural ya da referans öğesi, neden, isteğe bağlı ≤500 karakter not, iklim profili kodu, önerilen gün) | Evet → Supabase `content_feedback` | Önerilerin bölgeye göre düzeltilmesi | Evet (`user_id`) | Hayır | `supabase/migrations/20261225002000_create_content_feedback.sql` |
| 7 | Expo push belirteci ve platform (`ios`/`android`) | Evet → Supabase `push_tokens`; belirteç Expo push hizmetinin kimliğidir | Bildirim gönderebilmek (bugün gönderim yok; T5.6 gelince hava uyarısı) | Evet | Hayır: bildirim izni verilmezse kayıt yapılmaz | `supabase/migrations/20261225001000_create_push_tokens.sql`, `src/services/notifications/PushNotificationService.ts` |
| 8 | Hata kayıtları ve performans izleri (yığın izi, cihaz modeli, işletim sistemi sürümü, uygulama sürümü; etiketler `layer`/`feature`/`operation`) | Evet → Sentry (yalnızca DSN verilmişse) | Hata ayıklama, kararlılık | Hayır: `sendDefaultPii: false`, `Sentry.setUser` çağrılmaz | Evet (kullanıcı kapatamaz) | `src/lib/observability/sentry.ts` (`tracesSampleRate` prod'da 0.1) |
| 9 | Sesli not | **Ses uygulama tarafından kaydedilmez ve gönderilmez.** Tanımayı telefonun konuşma hizmeti yapar (iOS: Apple, Android: Google uygulaması); sonuç metin olarak #3'teki nota yazılır | Not yazdırmak | – | Hayır | `src/services/speech/SpeechService.ts`, `app.config.ts` (`androidSpeechServicePackages`) |
| 10 | Kamera görüntüsü | Hayır. Yalnızca QR okunur, görüntü saklanmaz, ses alınmaz | Kovan etiketi okumak | – | Hayır | `app.config.ts` (`recordAudioAndroid: false`), `src/features/scanner` |
| 11 | Oturum belirteci, toplu denetim oturumu, CSV dışa aktarma dosyası, QR etiket PDF'i | Hayır (CSV/PDF'i kullanıcı kendisi paylaşırsa paylaştığı uygulamaya gider) | – | – | – | `src/data/supabase/secureSessionStorage.ts`, `expo-sqlite/kv-store`, T6.6 |

Olmayanlar (formlarda "hayır" denmesinin dayanağı): reklam SDK'sı, analitik SDK'sı, reklam kimliği (IDFA/AAID), kişiler, fotoğraf galerisi, takvim, sağlık, finans verisi, arka planda konum, üçüncü taraflara satış ya da reklam amaçlı paylaşım yok. `package.json`'da reklam ya da analitik paketi yok (2026-12-25).

Aktarım güvenliği: Supabase, Sentry, Expo push ve Open-Meteo çağrılarının hepsi HTTPS. Telefondaki SQLite dosyası şifreli değil (`docs/SECURITY.md` §1, belirsiz); formlar yalnızca **aktarımda** şifrelemeyi sorar.

Silme: Ayarlar → Hesabı sil (`app/settings/delete-account.tsx`, T6.5). Sunucuda Auth kullanıcısı silinir; #2, #3, #4, #6, #7 `on delete cascade` ile gider. Sentry kayıtları kullanıcıya bağlı olmadığı için hesapla silinmez, Sentry'nin saklama süresiyle düşer.

## Açık boşluklar (doldurulmadan gönderilemez)

Bunlar karar ya da hesap bekliyor; metinlerde `⟨BOŞLUK: …⟩` diye işaretli. Uydurulmadı.

| Boşluk | Ne bekliyor | Etkilediği yerler |
|---|---|---|
| Şirket / geliştirici adı, mağaza hesap türü (bireysel mi kurumsal mı), kalıcı uygulama kimliği | **K2** | iOS "Telif hakkı", satıcı adı; Play geliştirici adı; `app.config.ts` → `BASE_APP_ID` |
| Fiyat, ücretsiz kovan sınırı, abonelik | **K1** (ve T6.1–T6.3) | Açıklamada fiyat cümlesi yok; abonelik gelince iki form da güncellenir |
| Gizlilik politikası metni ve **herkese açık URL'si** | **K4** (KVKK yurt dışı aktarım görüşü) ve T6.4 | İki mağazada da zorunlu alan. Supabase'in AB'de (Frankfurt) olduğu politikada yazılmalı |
| Hesap silme için **web adresi** | K2'den sonra bir web sayfası | Google Play zorunlu kılar (uygulama dışından silme isteği). Uygulama içi silme var |
| Destek URL'si / destek e-postası | K2 | iOS "Destek URL'si" zorunlu, Play'de iletişim e-postası zorunlu |
| İnceleme ekibi için giriş | Bir inceleme hesabı ve kod alma yolu | Giriş e-postayla gelen tek kullanımlık kodla; inceleyici kodu alamazsa uygulamaya giremez. Bkz. `ios/metadata.tr.md` §İnceleme notu |
| Giriş e-postasının SMTP sağlayıcısı | Dev/prod panelinde SMTP kurulumu (`TODO.md` Güncel Durum) | Gizlilik politikasında alt işleyen olarak anılmalı |
| Sentry'de IP saklama | Sentry projesi açılınca "Prevent Storing of IP Addresses" açılmalı | Açılmazsa Sentry IP adresinden yaklaşık konum çıkarabilir; formlar bu ayarın açık olduğunu varsayar |
| Uygulama simgesi ve açılış görseli | Tasarım | Repoda simge yok, `app.config.ts`'te `icon` tanımlı değil; iOS derlemesi 1024 × 1024 simge ister, Play 512 × 512 ister |
