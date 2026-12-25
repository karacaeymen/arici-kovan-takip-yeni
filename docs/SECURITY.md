# Güvenlik ve veri

Bu dosya uygulamanın hangi veriyi tuttuğunu, gizli değerlerin nerede durduğunu ve bu repoda Claude'un (ve her geliştiricinin) neyi değiştirebileceğini, neyi değiştirmeden önce sorması gerektiğini yazar. Yazılanlar 2026-12-24'te koddan okundu; doğrulanmamış olanlar "belirsiz" diye işaretlidir.

## 1. Uygulamanın tuttuğu veri

| Veri | Nerede | Not |
|---|---|---|
| E-posta adresi | Supabase Auth | Giriş e-posta + tek kullanımlık kodla (T1.7). Parola yok |
| Oturum belirteci | Telefonda `expo-secure-store` (`src/data/supabase/secureSessionStorage.ts`) | Web'de geliştirme için `localStorage`'a düşer (`web-shims/expo-secure-store.js`); bu yalnızca localhost denemesi içindir, güvenli depo değildir |
| İşletme adı, arılıklar, kovanlar, kraliçeler, denetim, ilaçlama, besleme, bal sağımı, taşıma, görev kayıtları | Telefonda SQLite (Drizzle) + Supabase Postgres | Her kayıt bir işletmeye bağlı; senkron `sync` Edge Function'ıyla |
| Arılık konumu (enlem, boylam) | Aynı | Yalnızca açık rıza panelinden sonra ve uygulama açıkken alınır (T2.1); arka planda konum istenmez. Elle de girilebilir |
| Notlar (sesli not dahil) | Aynı | Sesli notta ses kaydedilmez, yalnızca yazıya çevrilmiş metin saklanır |
| Kamera görüntüsü | Saklanmaz | Yalnızca QR okumak için; ses alınmaz |
| İçerik geri bildirimi ("Bu öneri bölgemde farklı": kural ya da referans öğesi, neden, isteğe bağlı not, iklim profili kodu) | Telefonda gönderilene kadar SQLite kuyruğu + Supabase `content_feedback` | T4.3. Konum gönderilmez. Kullanıcı yalnızca kendi kaydını ekler ve okur; kullanıcı silinince kayıtları da silinir |
| Toplu denetim oturumunun durumu | Telefonda `expo-sqlite/kv-store` | Sunucuya gitmez |
| Abonelik (satın alma geçmişi, Pro yetkisi) | RevenueCat + App Store / Google Play | T6.1. RevenueCat'e kullanıcı kimliği olarak Supabase kullanıcı kimliği gider; e-posta gönderilmez. Anahtar verilmemişse SDK kurulmaz |
| Hata kayıtları | Sentry (DSN verilmişse) | `sendDefaultPii: false`; etiketler `layer` / `feature` / `operation` |

Belirsiz olanlar:
- Telefondaki SQLite dosyasının şifrelenmediği görülüyor (kodda şifreleme ayarı yok); bunun bilinçli bir karar olup olmadığı yazılı değil.
- Hesap silmenin sunucu ve servis kısmı var (T6.5, `delete-account`), onay ekranı henüz yok; veri dışa aktarma (T6.6) henüz yok. Başka hesapla girişte önceki hesabın yerel verisi silinir (T1.7 eki).
- KVKK açısından AB'deki (Frankfurt) Supabase'e aktarım için hukuki görüş açık karar (K4).

## 2. Sunucu tarafı

- **Ortamlar:** yerel (Docker), dev ve prod Supabase projeleri, ikisi de Frankfurt. Proje kimlikleri `CLAUDE.md`'de.
- **RLS:** her tabloda RLS açık; politikalar işletmenin sahibine (`businesses.owner_id = auth.uid()`) göre ve bağlı kayıtların aynı işletmede olmasını şart koşar (`supabase/migrations/*_rls_*.sql`). Her tablonun pgTAP testi `supabase/tests/database/` altında; CI'da `test-db` işi koşar.
<<<<<<< HEAD
- **Edge Functions:** `sync` ve `reference-content` kullanıcının kendi JWT'siyle çalışır (`createUserClient`), yani RLS uygulanır. RLS'i atlayan `createServiceClient` yalnızca sistem işleri içindir: `health` ve `weather-forecast`'in ortak hava önbelleği (`weather_cache`; kullanıcılara kapalı tablo, 2026-12-24'te Eymen onayladı). `delete-account` (T6.5) yalnızca Auth kullanıcısını silmek için kullanır (`auth.admin.deleteUser`; silinen kimlik, Auth sunucusuna doğrulatılan belirtecin sahibidir; 2026-12-25'te Eymen onayladı). `weather-forecast` arılığı yine kullanıcının JWT'siyle okur. `weather-alerts` (T5.6, günlük cron) bütün kullanıcıların konumlu arılıklarını (kimlik, ad, konum, işletme sahibi), push belirteçlerini ve hava önbelleğini okur, Expo'nun geçersiz dediği belirteçleri siler; uç yalnızca `CRON_SECRET` başlığıyla çağrılır (2026-12-25'te Eymen onayladı).
=======
- **Edge Functions:** `sync` ve `reference-content` kullanıcının kendi JWT'siyle çalışır (`createUserClient`), yani RLS uygulanır. RLS'i atlayan `createServiceClient` yalnızca sistem işleri içindir: `health` ve `weather-forecast`'in ortak hava önbelleği (`weather_cache`; kullanıcılara kapalı tablo, 2026-12-24'te Eymen onayladı). `delete-account` (T6.5) yalnızca Auth kullanıcısını silmek için kullanır (`auth.admin.deleteUser`; silinen kimlik, Auth sunucusuna doğrulatılan belirtecin sahibidir; 2026-12-25'te Eymen onayladı). `weather-forecast` arılığı yine kullanıcının JWT'siyle okur. `revenuecat-webhook` (T6.2) RevenueCat bildirimi kullanıcı oturumu taşımadığı için yalnızca `entitlements` tablosunu yazmak üzere kullanır; ağ geçidinde JWT kontrolü kapalıdır (`verify_jwt = false`), istek `REVENUECAT_WEBHOOK_AUTH` gizli değeriyle doğrulanır, değer tanımlı değilse webhook hiçbir olay işlemez (2026-12-25'te Eymen onayladı).
>>>>>>> origin/main
- **Yükleme:** `main`'e gelen `supabase/**` değişikliği dev'e otomatik, prod'a GitHub `prod` ortamındaki onaydan sonra gider (`.github/workflows/deploy-functions.yml`).

## 3. Gizli değerler

GitHub'da bu repo 2026-12-24 itibarıyla **herkese açık** görünüyor (`TODO.md` T0.1 "private" der; bu çelişki açık). Bu yüzden repoya giren her dosya, commit ve PR açıklaması herkesçe okunabilir sayılır.

- Gerçek değerler **yalnızca** `.env.local` (git'e girmez), `supabase/.env.local`, EAS secrets ve GitHub Environments (`dev`, `prod`) içinde durur. Repoda yalnızca değersiz `.env.example` vardır.
- `EXPO_PUBLIC_` ile başlayan her değişken uygulamanın içine gömülür ve herkes okuyabilir. Buraya yalnızca Supabase URL'si, **anon** anahtar, uygulama sürümü, Sentry DSN ve RevenueCat'in açık (public, `appl_…` / `goog_…`) SDK anahtarları girer (RevenueCat anahtarları 2026-12-25'te Eymen onayladı; gizli `sk_…` anahtarı asla girmez). **Service role anahtarı, veritabanı parolası ya da erişim belirteci asla `EXPO_PUBLIC_` olmaz.**
- Ortam değişkenleri istemcide yalnızca `getConfig()` (`src/lib/config.ts`), Edge Function'larda `_shared/config.ts` üzerinden okunur.
- İmza ve anahtar dosyaları (`*.jks`, `*.keystore`, `*.p8`, `*.p12`, `*.key`, `*.pem`, `*.mobileprovision`, `credentials.json`) `.gitignore`'dadır; commit'lenmez.
- Bir gizli değer yanlışlıkla commit'lenirse silmek yetmez: değer ilgili panelden yenilenir (döndürülür) ve ekibe haber verilir.

## 4. Claude ne yapabilir, ne yapamaz

**Kendi başına yapabilir** (PR içinde, merge kullanıcıda):
- `CLAUDE.md` ve `TODO.md` kurallarına uyan kod, test ve doküman değişiklikleri.
- Yeni migration dosyası eklemek (RLS politikası ve pgTAP testiyle birlikte).
- Yerelde test, lint, typecheck ve yerel Supabase'i çalıştırmak.

**Önce sormalı:**
- Yeni npm paketi eklemek ya da paket sürümü değiştirmek (`CLAUDE.md`: önce `TODO.md`'ye yazılır).
- RLS politikasını gevşetmek, bir tablonun RLS'ini kapatmak ya da `createServiceClient`'ı yeni bir yerde kullanmak.
- Uygulamanın yeni bir izin istemesi (konum, kamera, mikrofon, bildirim) ya da yeni bir veri türü toplaması.
- `.github/workflows/*`, `eas.json`, `app.config.ts` içindeki kimlik ve izin metinleri, `supabase/config.toml` içindeki auth ayarları.
- Sentry'ye gönderilen veriyi genişletmek (`sendDefaultPii`, yeni etiketler).

**Yapmamalı:**
- `main`'e doğrudan push, PR'ı kendisi merge etmek, branch korumasını ya da zorunlu CI kontrollerini değiştirmek.
- Dev ya da prod Supabase'e elle yükleme (`supabase db push --linked`, `functions deploy`): bu iş CI'ın ve onayın işidir.
- Eski bir migration dosyasını düzenlemek.
- Gizli bir değeri bir dosyaya, commit'e, PR açıklamasına ya da sohbete yazmak.
- Testi atlamak, kapatmak ya da kuralı gevşeterek bir kontrolü geçirmek.
- Gerçek kullanıcı verisini (prod veritabanı) okumak ya da test için kullanmak.

## 5. Güvenlik sorunu bildirmek

Ayrı bir bildirim yolu tanımlanmamış. Bir açık fark edilirse herkese açık bir yere (issue, PR açıklaması) yazılmaz; ekibe (Eymen, Faruk) doğrudan iletilir.
