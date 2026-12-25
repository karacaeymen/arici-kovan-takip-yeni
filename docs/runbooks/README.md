# Olay rehberleri (runbook) ve alarmlar (T7.8)

Bu klasör, uygulama yayındayken bir şey bozulduğunda **ilk 15 dakikada ne yapılacağını** yazar. Her olayın kendi dosyası var; her alarm bir rehbere bağlanır. Yazılanlar 2026-12-25'te koddan okundu: rehberler kodun bugün gerçekten ürettiği log satırlarına, `health` fonksiyonuna ve Sentry etiketlerine dayanır. Kod değişirse (yeni log mesajı, yeni etiket) bu dosyalar da aynı PR'da güncellenir.

> Durum: Sentry hesabı henüz yok, alarmlar **kurulu değil**. Kurulum adımları aşağıda, §4'te (Eymen). Kurulmayan bir alarmın rehberi yine de elle bakmak için kullanılabilir.

## 1. Rehberler

| Olay | Rehber | Nereden fark edilir |
|---|---|---|
| Telefonlar senkron yapamıyor | [senkron-hatasi.md](senkron-hatasi.md) | Sentry `feature:sync`; `sync` fonksiyonunda 5xx |
| Giriş kodu e-postası gelmiyor | [giris-kodu-gelmiyor.md](giris-kodu-gelmiyor.md) | Sentry `feature:auth`; kullanıcı şikâyeti |
| Bir Edge Function 500 veriyor / veritabanına ulaşamıyor | [edge-function-hatasi.md](edge-function-hatasi.md) | `unhandled_error` log'u; `health` 503 |
| Hava durumu gelmiyor | [hava-saglayicisi-kapali.md](hava-saglayicisi-kapali.md) | `weather_provider_failed` log'u; `weather-forecast` 503 |
| Dev/prod yüklemesi takıldı ya da kırmızı | [takilan-yukleme.md](takilan-yukleme.md) | GitHub Actions "Deploy Supabase" |
| Bir ekran hata ekranına düşüyor | [ekran-hatasi.md](ekran-hatasi.md) | Sentry `layer:screen` |

## 2. Nereye bakılır

### Sentry (telefon tarafı)
Uygulama hataları `reportError` (`src/lib/observability/report.ts`) üzerinden yalnızca DSN verilmişse Sentry'ye gider (`src/lib/observability/sentry.ts`). Her olay şu etiketleri taşır:

| Etiket | Değerler | Nereden |
|---|---|---|
| `layer` | `screen`, `service`, `repository` | `ErrorBoundary` → `screen`; `withServiceErrors` → `service` (repository sarılınca `repository`) |
| `feature` | Servislerde `sync`, `auth`, `weather`, `notifications`, `background`, `calendar`, `reference`, `speech`, `location`, `navigation`, `export`, `onboarding`, `apiary`, `hive`, `queen`, `inspection`, `treatment`, `feeding`, `harvest` Ekranlarda rota grubu: `root`, `auth`, `tabs`, `apiary`, `hive`, `inspection`, `treatment`, `feeding`, `harvest`, `settings`, `onboarding` | `withServiceErrors(…, { feature })`, `reportScreenError('<grup>')` |
| `operation` | Hatanın çıktığı metot, ör. `sync`, `push`, `pull`, `afterSync`, `requestCode`, `verifyCode`, `refresh` | `withServiceErrors` metot adını otomatik yazar |
| `environment` | `development`, `preview`, `production` | `EXPO_PUBLIC_APP_VARIANT` |

`sendDefaultPii: false` olduğu için olaylarda e-posta, IP gibi kişisel veri yoktur. Bilerek **Sentry'ye gönderilmeyenler** (beklenen durumlar): senkronda bağlantı yokluğu (`network`), oturum yok (`unauthorized`, 401), güncelleme gerekiyor (`update_required`, 426); girişte yanlış kod, geçersiz adres ve sıklık sınırı (`invalid_code`, `invalid_email`, `rate_limited`, `network`). Yani bu durumlar alarm üretmez; kullanıcı şikâyetiyle gelir.

> Not: Sentry'nin Expo Router rota bilgisini olaya ekleyemeyebileceği biliniyor (`TODO.md` Güncel Durum, Metro uyarısı). Hangi ekran olduğunu `feature` etiketinden okuyun.

### Supabase log'ları (sunucu tarafı)
Edge Function'lar her satırı tek bir JSON olarak yazar (`supabase/functions/_shared/observability/logger.ts`):

```json
{"level":"error","time":"…","function":"sync","route":"POST /sync/push","msg":"unhandled_error","error":{"name":"Error","message":"…","stack":"…"}}
```

Panelde: Supabase → proje → **Edge Functions → <fonksiyon> → Logs**; ya da **Logs → Edge Functions**. `function_logs` kaynağı bu konsol satırlarını, `function_edge_logs` her isteğin HTTP durum kodunu tutar; ikisi `execution_id` ile eşleşir. Arama kutusuna `msg` değerini (ör. `unhandled_error`) yazmak yeter. Log'lar Free planda 1 gün, Pro'da 7 gün tutulur: olaya geç bakılırsa kanıt silinmiş olabilir.

Kodun bugün ürettiği mesajların tamamı:

| `msg` | Seviye | Fonksiyon | Anlamı | Rehber |
|---|---|---|---|---|
| `unhandled_error` | error | hepsi | Route'tan beklenmeyen hata çıktı, istemciye 500 `internal_error` döndü (`_shared/http/errors.ts`). Repository'ler DB hatasında `"<rpc/tablo> başarısız/okunamadı: …"` mesajıyla fırlatır | [edge-function-hatasi.md](edge-function-hatasi.md) |
| `health_degraded` | warn | `health` | `health_ping` cevap vermedi; `health` 503 döndü | [edge-function-hatasi.md](edge-function-hatasi.md) |
| `weather_provider_failed` | warn | `weather-forecast` | Sağlayıcıya (Open-Meteo) ulaşılamadı; `hasStaleCache` true ise eski veri döndü, false ise 503 | [hava-saglayicisi-kapali.md](hava-saglayicisi-kapali.md) |
| `weather_cache_read_failed` / `weather_cache_write_failed` | warn | `weather-forecast` | `weather_cache` tablosu okunamadı/yazılamadı; istek yine sağlayıcıdan cevaplanır | [hava-saglayicisi-kapali.md](hava-saglayicisi-kapali.md) |
| `weather_cache_payload_invalid` | warn | `weather-forecast` | Önbellekteki kayıt şemaya uymuyor; yok sayılır | [hava-saglayicisi-kapali.md](hava-saglayicisi-kapali.md) |
| `account_deletion_unauthorized` | warn | `delete-account` | Silme isteğindeki belirteç doğrulanamadı | [edge-function-hatasi.md](edge-function-hatasi.md) |
| `account_deleted` | info | `delete-account` | Hesap silindi (bilgi; alarm değil) | — |

`sync`, `reference-content`, `push-tokens` ve `content-feedback` başarılı istekte log yazmaz; hatalar yalnızca `unhandled_error` olarak görünür.

### `health` fonksiyonu
`GET https://<proje>.supabase.co/functions/v1/health` oturum istemez (`verify_jwt = false`). Veritabanı ayaktaysa 200 ve `{"status":"ok","checks":{"database":"ok"}}`, değilse 503 ve `"status":"degraded"`, `"database":"error"` döner. Yalnızca veritabanını yoklar; Auth, e-posta ve hava sağlayıcısını **yoklamaz**. Yükleme işi her yüklemeden sonra bunu çağırır (`.github/workflows/deploy-functions.yml`); düzenli aralıkla çağıran bir şey henüz yok (§4, alarm A8).

## 3. Kurulacak alarmlar

Hepsi yalnızca `production` ortamı için; `preview`'da aynı kurallar bildirim yerine yalnızca e-postayla kurulabilir. Eşikler ilk ay için başlangıç değeridir; gürültü yaparsa artırılır, değişiklik buraya yazılır.

| # | Seviye | Nerede | Kural | Bildirim | Rehber |
|---|---|---|---|---|---|
| A1 | Ekran | Sentry, issue alert | Yeni issue **ve** etiket `layer` = `screen` | Hemen | [ekran-hatasi.md](ekran-hatasi.md) |
| A2 | Ekran | Sentry, issue alert | Çözülmüş issue geri geldi (regression), `layer` = `screen` | Hemen | [ekran-hatasi.md](ekran-hatasi.md) |
| A3 | Servis | Sentry, issue alert | Yeni issue, `layer` = `service` veya `repository` | Hemen | Etikete göre: `feature:sync` → [senkron](senkron-hatasi.md), `feature:auth` → [giriş](giris-kodu-gelmiyor.md), `feature:weather` → [hava](hava-saglayicisi-kapali.md), diğerleri → [ekran-hatasi.md](ekran-hatasi.md) §Servis hatası |
| A4 | Servis | Sentry, issue alert | `feature` = `sync` ve 1 saatte > 20 olay | Hemen | [senkron-hatasi.md](senkron-hatasi.md) |
| A5 | Servis | Sentry, issue alert | `feature` = `auth` ve `operation` = `requestCode`, 1 saatte > 5 olay | Hemen | [giris-kodu-gelmiyor.md](giris-kodu-gelmiyor.md) |
| A6 | Servis | Sentry, metric/release health | Crash-free oturum oranı < %99 (T7.6 hedefi) | Günlük özet | [ekran-hatasi.md](ekran-hatasi.md) |
| A7 | Backend route | Supabase log'u → Sentry (log drain) ya da günlük elle sorgu | `msg` = `unhandled_error`, 15 dk'da ≥ 1 | Hemen | [edge-function-hatasi.md](edge-function-hatasi.md) |
| A8 | Backend | Dış uptime izleyici | `health` 5 dk arayla; 2 kez üst üste 200 değilse | Hemen | [edge-function-hatasi.md](edge-function-hatasi.md) §health |
| A9 | Backend route | Supabase log'u | `msg` = `weather_provider_failed` ve `hasStaleCache` = false, 1 saatte ≥ 10 | Günlük özet | [hava-saglayicisi-kapali.md](hava-saglayicisi-kapali.md) |
| A10 | Yükleme | GitHub | "Deploy Supabase" işi başarısız ya da `prod` onayı 24 saatten uzun bekliyor | GitHub e-postası | [takilan-yukleme.md](takilan-yukleme.md) |

## 4. Kurulum adımları (Eymen)

Bunlar hesap ve panel işleridir; Claude yapmaz. Sırası:

1. **Sentry hesabı ve projesi.** sentry.io'da organizasyon ve bir React Native projesi açılır. DSN, EAS secrets'a `EXPO_PUBLIC_SENTRY_DSN` olarak her profil için (`preview`, `production`) girilir; repoya yazılmaz. `preview` derlemesinde bilerek bir hata üretilip olayın `layer`/`feature`/`operation` etiketleriyle geldiği görülür; bu, `TODO.md` T0.7'deki açık kutucuğu da kapatır.
2. **Kaynak haritaları.** `TODO.md` T0.7 notuna göre `@sentry/react-native/expo` eklentisi `app.config.ts`'e eklenir ve EAS'e Sentry yükleme belirteci (auth token) gizli olarak girilir. `app.config.ts` değişikliği onay istediği için (docs/SECURITY.md §4) ayrı bir PR'da yapılır. Bu olmadan yığın izleri küçültülmüş kodla gelir ve rehberlerdeki "hangi dosya" adımı zorlaşır.
3. **Bildirim kanalı.** Sentry → Settings → Integrations'ta e-posta yeterli; ekip bir sohbet aracı kullanıyorsa o bağlanır. Alarm kimin telefonuna gidecek, kararlaştırılır (bkz. §5).
4. **A1–A5 issue alert'leri.** Sentry → Alerts → Create Alert → Issues. Ortam: `production`. Tetikleyici: "A new issue is created" (A2 için "issue changes state from resolved to unresolved"). Filtre: "The event's tags match" `layer` eşittir `screen` (A3 için `layer` `service` ya da `repository`). A4/A5'te tetikleyici "An event is captured" ve frekans filtresi "Number of events in an issue is more than N in 1 hour". Her alarmın açıklamasına bu tablodaki rehberin GitHub bağlantısı yazılır.
5. **A6 crash-free oranı.** Sentry → Alerts → Create Alert → Crash Free Session Rate (sürüm sağlığı açık olmalı; React Native SDK oturumları varsayılan toplar). Eşik %99.
6. **A7 ve A9, sunucu log'ları.** İki yol var:
   - **Log drain (Pro plan ve üstü):** Supabase → Project Settings → Log Drains → Sentry hedefi eklenir. Sonra Sentry'de `msg:unhandled_error` için alarm kurulur. Ücretlidir (drain başına ve olay başına); maliyete bakıp karar verin.
   - **Drain yoksa:** Her sabah Supabase → Logs → Edge Functions'ta `unhandled_error` ve `weather_provider_failed` aranır (README §2). Bu bir alarm değildir; yayından önce drain kararının verilmesi önerilir.
7. **A8 `health` izleyicisi.** Sentry'nin uptime izleyicisi ya da herhangi bir ücretsiz dış izleyici (ör. 5 dk aralıklı HTTP kontrolü) prod `health` adresine kurulur; beklenen yanıt 200. Alternatif olarak zamanlanmış bir GitHub Actions işi yazılabilir, ama `.github/workflows/*` değişikliği onay ister; istenirse ayrı PR olarak önerilir.
8. **A10.** GitHub → Settings → Notifications → Actions: "Send notifications for failed workflows only" açık. `prod` onayını bekleyen yükleme için ayrı bildirim yok; haftalık kontrol listesine eklenir.
9. Kurulan her alarm bu dosyadaki tabloda "kurulu" diye işaretlenir ve `TODO.md` T7.8 kutucuğu ancak hepsi kurulu ve birer kez denenmişse kapatılır.

## 5. Açık kararlar

- Alarm kime gider, gece ve hafta sonu kim bakar? (Ekip iki kişi: Eymen ve Faruk.)
- Supabase planı ve log drain'in maliyeti (A7, A9).
- Kullanıcıya sorun duyurusu nereden yapılır (mağaza açıklaması, uygulama içi şerit)? Bugün uygulamada sunucudan gelen bir duyuru kanalı yok.

## Her olayda ortak adımlar

1. Etkiyi ölç: kaç kullanıcı, hangi ortam (`production` mı), ne zamandan beri (Sentry'de issue'nun "First seen"i; Supabase log'unda ilk satır).
2. Son değişikliğe bak: son mağaza sürümü ve son "Deploy Supabase" koşusu. Olay bir yüklemeden hemen sonra başladıysa önce o değişiklik şüphelidir.
3. Geri alma tercih edilir: sunucuda önceki commit'e dönen bir PR (revert) açılır ve normal yükleme yoluyla gider; elle `functions deploy` yapılmaz (docs/SECURITY.md §4).
4. Gizli değer, kullanıcı e-postası ya da kullanıcı verisi issue'ya, PR'a ya da sohbete yazılmaz. Repo herkese açıktır.
5. Kapanışta: kök neden, etki ve alınacak önlem bu klasöre değil, `TODO.md`'deki ilgili göreve ya da yeni bir göreve yazılır; rehber eksik çıktıysa rehber güncellenir.
