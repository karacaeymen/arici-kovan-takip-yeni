# TODO.md — Arıcı Kovan Takip (MVP Yol Haritası)

> **Sıfırdan başlangıç sürümü.** Daha önce yapılan hiçbir görev tamamlanmış sayılmaz; tüm görevler bu belgedeki modüler yapıya göre yeniden yapılır.

Mimari kurallar için önce `CLAUDE.md`, ardından bu belgenin **§1 Mimari Modülerlik Standartları** bölümü okunmalıdır. Bir görev, kabul kriterleri **iOS ve Android'de** doğrulanmadan tamamlanmış sayılmaz (aksi belirtilmedikçe). Görev ID'leri `T<faz>.<sıra>` biçimindedir. Her görevin **Dosyalar** satırı, o görevde açılacak dosyaların bağlayıcı listesidir; listede olmayan bir katmana kod yazmak gerekirse önce bu belge güncellenir.

> Not: Proje TypeScript'tir; "JSX dosyası" ifadesi bu belgede `.tsx` dosyası anlamına gelir.

---

## §1 Mimari Modülerlik Standartları

### 1.1 Temel ilkeler
1. **Her endpoint ayrı dosyadır.** Frontend'de her ekran rotası (`app/**`) ayrı bir `.tsx` dosyası; backend'de her HTTP uç noktası ayrı bir `*.route.ts` dosyasıdır.
2. **Route katmanı ince kalır.** Route dosyası yalnızca isteği/parametreyi alır, doğrular ve bir alt katmana devreder. İş mantığı, DB erişimi veya üçüncü parti çağrısı içermez.
3. **İş mantığı servistedir.** Backend'de `services/*.service.ts`, frontend'de `*Service.ts` dosyaları iş akışını yönetir. Servisler HTTP nesnesi (`Request`/`Response`) ya da React bileşeni bilmez.
4. **Bileşenler parçalanır.** Ekranlar alt bileşenlerden birleştirilir; her alt bileşen kendi dosyasındadır ve veriyi yalnızca props ile alır.
5. **Bağımlılık yönü tek yönlüdür** (aşağıdaki tablolar). Ters yöndeki import ESLint tarafından engellenir (T0.2).
6. **Bağımlılıklar enjekte edilir.** Servisler bağımlılıklarını (repository, provider, `Clock`) fabrika/constructor parametresi olarak alır; böylece mock'la izole test edilir.

### 1.2 Frontend katmanları

| Katman | Konum | Sorumluluk | Import edebileceği |
|---|---|---|---|
| **Route** | `app/**/*.tsx` | URL parametresini okur, **tek** bir Screen render eder (≤ 30 satır) | `src/features/*/screens` |
| **Screen** | `src/features/<feature>/screens/<Ad>Screen.tsx` | Alt bileşenleri birleştirir, hook'ları çağırır | aynı feature'ın `components`, `hooks`; `src/components/ui`; `theme`; `i18n` |
| **Component** | `src/features/<feature>/components/<Ad>.tsx`, `src/components/ui/<Ad>/<Ad>.tsx` | Sunum; veri yalnızca props ile | `src/components/ui`, `theme`, `i18n`, `src/lib/format` |
| **Hook** | `src/features/<feature>/hooks/use<Ad>.ts` | Ekran durumu, form durumu, servis çağrısı | `services`, `domain` (tipler) |
| **Service** | `src/features/<feature>/services/<Ad>Service.ts` (feature'a özel), `src/services/<alan>/<Ad>Service.ts` (çapraz: auth, sync, bildirim, konum, abonelik) | İş akışı koordinasyonu | `domain`, `data/repositories`, `data/api`, `lib`, platform adaptörleri |
| **Domain** | `src/domain/**` | Saf iş kuralları, varlıklar, hesaplamalar | yalnızca `zod` ve `src/lib` saf yardımcıları |
| **Repository** | `src/data/repositories/<Varlık>Repository.ts` | Yerel SQLite CRUD + outbox + canlı sorgu (`watch*`) | `data/db`, `domain` (tipler) |
| **API client** | `src/data/api/<fonksiyon>.client.ts` | Backend Edge Function'a tek bir HTTP istemcisi (backend fonksiyonu başına bir dosya) | `src/data/supabase/client.ts`, `domain` (tipler) |

Okuma (canlı sorgu) akışı: `Screen → hook → Service.watch*() → Repository.watch*()`. Hook'lar repository'ye doğrudan erişmez.

### 1.3 Frontend klasör yapısı
```
app/                                # Expo Router — her dosya = tek endpoint/ekran
  _layout.tsx
  (auth)/login.tsx                  # → features/auth/screens/LoginScreen.tsx
  (tabs)/index.tsx                  # → features/home/screens/HomeScreen.tsx
  ...                               # tam liste: §1.7 Ekran Rota Haritası
src/
  features/
    <feature>/                      # auth, onboarding, apiary, hive, queen, inspection,
      screens/<Ad>Screen.tsx        #   treatment, feeding, harvest, calendar, weather,
      components/<Ad>.tsx           #   settings, legal, subscription, scanner, home
      hooks/use<Ad>.ts
      services/<Ad>Service.ts
      <dosya>.test.ts(x)            # test, test ettiği dosyanın yanında
  components/ui/<Ad>/<Ad>.tsx       # ortak saha modu bileşenleri (+ <Ad>.test.tsx)
  services/                         # çapraz servisler: auth/, sync/, notifications/,
                                    #   location/, subscription/, background/
  domain/
    entities/<varlık>.ts            # zod şeması + tip
    calendar/                       # RuleEngine.ts, rules/<Kural>Rule.ts
    <alan>/<hesap>.ts               # saf hesaplamalar (queen, treatment, harvest…)
  data/
    db/client.ts, db/schema/<tablo>.ts, db/schema/index.ts
    repositories/<Varlık>Repository.ts
    api/<fonksiyon>.client.ts
    supabase/client.ts
  lib/                              # clock.ts, format.ts, config.ts, result.ts
  theme/                            # colors, spacing, typography, radius
  i18n/                             # index.ts, tr.json
```

### 1.4 Backend katmanları (Supabase Edge Functions, Deno)

| Katman | Konum | Sorumluluk | Import edebileceği |
|---|---|---|---|
| **Giriş** | `functions/<fonksiyon>/index.ts` | Yalnızca router'ı kurar, route'ları kaydeder, `Deno.serve` (≤ 25 satır) | `routes/*`, `_shared/http` |
| **Route** | `functions/<fonksiyon>/routes/<ad>.route.ts` | **Bir** metot+yol: kimlik doğrulama, zod ile girdi doğrulama, servisi çağırma, sonucu HTTP yanıtına çevirme (≤ 80 satır) | `services/*`, `_shared/http`, `_shared/auth`, `_shared/validation` |
| **Service** | `functions/<fonksiyon>/services/<ad>.service.ts` | İş mantığı, hesaplama, koordinasyon. `Request`/`Response` bilmez | `repositories/*`, `providers/*`, `_shared/domain`, `_shared/clock` |
| **Repository** | `functions/<fonksiyon>/repositories/<ad>.repository.ts` | SQL / supabase-js / RPC çağrıları | `_shared/db` |
| **Provider** | `functions/<fonksiyon>/providers/<ad>.provider.ts` | Üçüncü parti API entegrasyonu (bir arayüzün uygulaması) | `_shared/http-client` |
| **Shared** | `functions/_shared/**` | Router, yanıt/hata yardımcıları, CORS, DB istemcisi, auth, logger, config | hiçbir fonksiyon klasöründen import etmez |

> `_` ile başlayan klasörler Supabase tarafından ayrı fonksiyon olarak deploy edilmez; ortak kod bu yüzden `_shared/` altındadır. `routes/`, `services/` vb. klasörler her zaman ilgili fonksiyon klasörünün **içindedir**.

### 1.5 Backend klasör yapısı
```
supabase/
  config.toml
  migrations/<zaman>_<ad>.sql       # tablo/politika/fonksiyon başına ayrı migration
  seed/reference/<alan>.sql         # referans içerik (T4.2)
  tests/database/<ad>_test.sql      # pgTAP
  functions/
    _shared/
      http/router.ts                # Hono tabanlı router fabrikası (basePath = fonksiyon adı)
      http/response.ts              # ok(), created(), noContent()
      http/errors.ts                # AppError, hata → HTTP eşleme
      http/cors.ts
      auth/require-user.ts          # JWT doğrulama, kullanıcı/işletme bağlamı
      validation/parse.ts           # zod ile body/query/param doğrulama
      db/client.ts                  # kullanıcı JWT'li ve service-role istemci fabrikaları
      observability/logger.ts       # fonksiyon+route etiketli yapılandırılmış log
      config.ts                     # ortam değişkenleri (zod ile doğrulanmış)
      clock.ts
    <fonksiyon>/
      index.ts
      routes/<ad>.route.ts
      services/<ad>.service.ts
      repositories/<ad>.repository.ts
      providers/<ad>.provider.ts    # gerekiyorsa
      tests/<ad>.test.ts            # deno test
```

### 1.6 Backend Endpoint Haritası

| Fonksiyon | Metot ve yol | Route dosyası | Servis(ler) | Görev |
|---|---|---|---|---|
| `health` | `GET /health` | `health.route.ts` | `health.service.ts` | T0.4 |
| `sync` | `POST /sync/push` | `push.route.ts` | `sync-push.service.ts` | T1.2 |
| `sync` | `GET /sync/pull` | `pull.route.ts` | `sync-pull.service.ts` | T1.2 |
| `reference-content` | `GET /reference-content/manifest` | `manifest.route.ts` | `reference-manifest.service.ts` | T4.1 |
| `reference-content` | `GET /reference-content/:table` | `content.route.ts` | `reference-content.service.ts` | T4.1 |
| `content-feedback` | `POST /content-feedback` | `feedback.route.ts` | `content-feedback.service.ts` | T4.3 |
| `weather-forecast` | `GET /weather-forecast/:apiaryId` | `forecast.route.ts` | `forecast.service.ts`, `forecast-cache.service.ts` (+ `open-meteo.provider.ts`) | T5.1 |
| `push-tokens` | `POST /push-tokens` | `register.route.ts` | `push-token.service.ts` | T5.5 |
| `push-tokens` | `DELETE /push-tokens/:token` | `unregister.route.ts` | `push-token.service.ts` | T5.5 |
| `weather-alerts` | `POST /weather-alerts/run` (cron) | `run.route.ts` | `alert-evaluator.service.ts`, `push-sender.service.ts` | T5.6 |
| `revenuecat-webhook` | `POST /revenuecat-webhook` | `webhook.route.ts` | `entitlement.service.ts` | T6.2 |
| `delete-account` | `POST /delete-account` | `delete-account.route.ts` | `account-deletion.service.ts` | T6.5 |

Her satır için istemci tarafında `src/data/api/<fonksiyon>.client.ts` dosyası bulunur.

### 1.7 Ekran Rota Haritası

| Rota dosyası (`app/`) | Screen bileşeni | Görev |
|---|---|---|
| `_layout.tsx`, `(auth)/_layout.tsx`, `(tabs)/_layout.tsx` | — (yalnızca layout) | T0.1 |
| `(tabs)/index.tsx` | `home/screens/HomeScreen.tsx` | T0.1 (iskelet), T4.7 (bugünün görevleri) |
| `(auth)/login.tsx` | `auth/screens/LoginScreen.tsx` | T1.7 |
| `(auth)/otp-verify.tsx` | `auth/screens/OtpVerifyScreen.tsx` | T1.7 |
| `onboarding/business-name.tsx` | `onboarding/screens/BusinessNameScreen.tsx` | T1.8 |
| `onboarding/first-apiary.tsx` | `onboarding/screens/FirstApiaryScreen.tsx` | T1.8 |
| `onboarding/notifications.tsx` | `onboarding/screens/NotificationPermissionScreen.tsx` | T1.8 |
| `(tabs)/settings.tsx` | `settings/screens/SettingsScreen.tsx` | T1.9 |
| `settings/sync-status.tsx` | `settings/screens/SyncStatusScreen.tsx` | T1.9 |
| `(tabs)/apiaries.tsx` | `apiary/screens/ApiaryListScreen.tsx` | T2.2 |
| `apiaries/new.tsx` | `apiary/screens/ApiaryCreateScreen.tsx` | T2.2 |
| `apiaries/[id]/index.tsx` | `apiary/screens/ApiaryDetailScreen.tsx` | T2.2 |
| `apiaries/[id]/edit.tsx` | `apiary/screens/ApiaryEditScreen.tsx` | T2.2 |
| `hives/new.tsx` | `hive/screens/HiveCreateScreen.tsx` | T2.3 |
| `hives/bulk-new.tsx` | `hive/screens/HiveBulkCreateScreen.tsx` | T2.3 |
| `hives/index.tsx` | `hive/screens/HiveListScreen.tsx` | T2.4 |
| `hives/[id]/queen.tsx` | `queen/screens/QueenHistoryScreen.tsx` | T2.5 |
| `hives/relocate.tsx` | `hive/screens/HiveRelocateScreen.tsx` | T2.6 |
| `hives/qr-print.tsx` | `hive/screens/QrPrintScreen.tsx` | T2.7 |
| `scanner.tsx` | `scanner/screens/ScannerScreen.tsx` | T2.8 |
| `inspections/[hiveId]/new.tsx` | `inspection/screens/InspectionCreateScreen.tsx` | T3.1 |
| `inspections/session.tsx` | `inspection/screens/InspectionSessionScreen.tsx` | T3.2 |
| `inspections/summary.tsx` | `inspection/screens/InspectionSummaryScreen.tsx` | T3.2 |
| `treatments/new.tsx` | `treatment/screens/TreatmentCreateScreen.tsx` | T3.3 |
| `feedings/new.tsx` | `feeding/screens/FeedingCreateScreen.tsx` | T3.4 |
| `harvests/new.tsx` | `harvest/screens/HarvestCreateScreen.tsx` | T3.5 |
| `hives/[id]/index.tsx` | `hive/screens/HiveDetailScreen.tsx` | T3.6 |
| `apiaries/[id]/dashboard.tsx` | `apiary/screens/ApiaryDashboardScreen.tsx` | T3.7 |
| `(tabs)/calendar.tsx` | `calendar/screens/CalendarScreen.tsx` | T4.7 |
| `tasks/[id].tsx` | `calendar/screens/TaskDetailScreen.tsx` | T4.7 |
| `legal/disclaimer.tsx` | `legal/screens/DisclaimerScreen.tsx` | T4.8 |
| `weather/[apiaryId].tsx` | `weather/screens/WeatherDetailScreen.tsx` | T5.2 |
| `settings/notifications.tsx` | `settings/screens/NotificationSettingsScreen.tsx` | T5.4 |
| `paywall.tsx` (modal) | `subscription/screens/PaywallScreen.tsx` | T6.3 |
| `settings/subscription.tsx` | `subscription/screens/SubscriptionScreen.tsx` | T6.3 |
| `legal/privacy.tsx`, `legal/terms.tsx`, `legal/kvkk.tsx` | `legal/screens/PrivacyScreen.tsx`, `TermsScreen.tsx`, `KvkkScreen.tsx` | T6.4 |
| `settings/delete-account.tsx` | `settings/screens/DeleteAccountScreen.tsx` | T6.5 |
| `settings/export-data.tsx` | `settings/screens/ExportDataScreen.tsx` | T6.6 |

### 1.8 Adlandırma
- **Frontend:** Screen `PascalCaseScreen.tsx`, bileşen `PascalCase.tsx`, hook `useCamelCase.ts`, servis `PascalCaseService.ts`, repository `PascalCaseRepository.ts`, API istemcisi `kebab-case.client.ts`, domain `kebab-case.ts`.
- **Backend:** `kebab-case.route.ts`, `kebab-case.service.ts`, `kebab-case.repository.ts`, `kebab-case.provider.ts`; fonksiyon klasörleri `kebab-case`.
- **Test:** test ettiği dosyanın yanında `<dosya>.test.ts(x)`; backend'de `tests/<ad>.test.ts`.

### 1.9 Boyut sınırları (ESLint `max-lines` ile zorlanır)
| Dosya türü | Üst sınır |
|---|---|
| `app/**` route dosyası | 30 satır |
| Backend `index.ts` | 25 satır |
| Backend `*.route.ts` | 80 satır |
| Screen | 150 satır |
| Component | 150 satır |
| Service / hook | 250 satır |

Sınırı aşan dosya bölünür; istisna gerekiyorsa gerekçesiyle `eslint-disable` yorumu ve PR açıklaması zorunludur.

### 1.10 Yeni endpoint ekleme kontrol listesi
**Frontend ekranı:**
1. `app/<yol>.tsx` → yalnızca parametre okuma + `<XScreen />`.
2. `src/features/<feature>/screens/XScreen.tsx` → bileşenleri birleştirir.
3. Alt parçalar `components/` altında ayrı dosyalar.
4. Durum ve servis çağrıları `hooks/useX.ts` içinde.
5. İş mantığı `services/XService.ts` içinde; saf hesaplar `src/domain` altında.
6. Screen, hook, servis ve domain için ayrı testler. §1.7 tablosuna satır eklenir.

**Backend endpoint'i:**
1. `functions/<fonksiyon>/routes/<ad>.route.ts` → doğrula, servisi çağır, yanıtla.
2. `services/<ad>.service.ts` → iş mantığı, bağımlılıklar parametreyle.
3. DB erişimi `repositories/`, dış API `providers/` altında.
4. `index.ts` içinde route kaydı (tek satır).
5. Servis için mock'lu birim testi, route için istek → yanıt testi (servis stub'lanmış).
6. `src/data/api/<fonksiyon>.client.ts` güncellenir. §1.6 tablosuna satır eklenir.

---

## Güncel Durum (her görev sonunda güncellenir)
- **Son güncelleme**: 2026-12-25 (PR 63–65 ekranlar: T5.2 hava kartı ve hava ekranı, T5.4 bildirim ayarları, T4.7 takvim; PR 66–72, ekransız: T7.5 mağaza metinleri, T7.8 olay rehberleri, T6.1 abonelik servisi ve oturuma bağlanması, T7.1 Maestro akışları, T6.2 kovan sınırı (kapalı) ve webhook; T5.6 hava uyarıları), 2026-12-25 (PR 53–61, hepsi ekransız: T5.5, T6.6, T5.4, T5.7, T7.2, T4.3, T6.5, T5.2, T5.3; Expo Go'da açılış hatası düzeltmesi; Faruk için yeni Android test planı; sahipsiz beş iş: süren ilaçlamaya bitiş tarihi, toplu Besle/İlaçla, hesap silme, dışa aktarma ve öneri geri bildirimi ekranları), 2026-12-24 (T4.2, T4.4, T4.5, T4.6, T5.1; önceki: Tasarım v2: Stitch tasarımı tema, ortak bileşenler, giriş, Ayarlar, arılık, kovan ve kraliçe ekranlarına işlendi; yazı tipi PT Sans + PT Serif, `npm install` gerekir; testler yeşil, cihazda denenmedi — ayrıntı docs/tasarim/MOBILE-DESIGN.md "Tasarım v2"), 2026-12-07 (T1.7 değişikliği: giriş telefon + SMS yerine e-posta + kodla, `eymen/ui-polish` dalında; testler yeşil, cihazda denenmedi; dev/prod panel ayarı bekliyor), 2026-12-06 (T2.5 kraliçe takibi; T1.7 eki: başka hesapla girişte önceki hesabın yerel verisi silinir; PR incelemesi bekliyor, cihazda denenmedi; bakım: Expo 58.1.1 ve uyumlu paketler)
- **Tamamlanan**: T0.1 (iskelet), T0.2 (ESLint katman kuralları, Prettier, husky + lint-staged), T0.3 (Jest unit/ui, Clock, deno test), T0.4 (Supabase yerel + dev `uakawqlztstbmmyimmjy` + prod `cnmycgkyofuyucscjxwm`, Frankfurt; `health` üç ortamda 200), T1.1 (domain varlıkları + zod şemaları; saf TypeScript, cihaz doğrulaması gerektirmez), T1.2 (10 tablo + `sync` fonksiyonu; dev'e 2026-11-22, prod'a 2026-12-03 onaylı yüklemeyle gitti), T1.3 (her tablo için işletme bazlı RLS + bağlı kayıtların aynı işletmede olma şartı; 10 pgTAP dosyası), T1.5 (11 repository + ortak çekirdek; saf veri katmanı, cihaz doğrulaması gerektirmez)
- **Devam eden**: Bakım (2026-12-02; `package.json`, `package-lock.json`): Expo 58.0.19 → 58.1.1, React Native 0.88.0 → 0.88.1 ve Expo'nun önerdiği diğer paket sürümleri; typecheck, lint, testler, Android paketi ve `expo-doctor` temiz, **güncellemeden sonra cihazda denenmedi** (2026-12-01 denemesi 58.0.19 ileydi). Bilinen uyarı: Metro'nun `expo-router/build/global-state/router-store` uyarısı `@sentry/react-native`'den geliyor (expo-router'da artık olmayan iç dosyayı `try/catch` içinde arıyor); uygulamayı etkilemez ama Sentry olaylarına Expo Router rota bilgisi eklenmeyebilir, T0.7 doğrulamasında bakılmalı, Ortam (2026-12-03): Faruk'un `.env.local`'ında dev değerleri var, dev'e bağlantı doğrulandı (`health` 200, anon anahtar kabul ediliyor); dev'de telefonla giriş Faruk'un Twilio kurulumunu bekliyor. T2.5 (kraliçe takibi: kovanın kraliçe ekranı, renk diski, yaş, ekleme/değiştirme ve kraliçe geçmişi; testler yeşil; T2.4'ün üstüne kurulu, PR incelemesi bekliyor; Android ve iOS'ta denenmedi), T2.4 (kovan listesi: arama, durum filtresi, toplu durum değişikliği; testler yeşil; T2.3'ün üstüne kurulu, PR incelemesi bekliyor; Android ve iOS'ta denenmedi), T2.3 (kovan oluşturma: arılık detayından tekli ve toplu ekleme, numara önerisi ve işletme içinde benzersiz numara; testler yeşil; T2.2'nin üstüne kurulu, PR incelemesi bekliyor; Android ve iOS'ta denenmedi), T2.2 (arılık yönetimi: Arılıklar sekmesi, ekleme/detay/düzenleme ekranları, konum ve iklim bölgesi seçimi; testler yeşil; Android/Expo Go 2026-12-04 yerel Supabase'le doğrulandı: sekme, ekleme, açık rıza paneli ve konum izni, telefondan konum, iklim bölgesi seçimi (yerel deneme içeriğiyle), elle konum ve hatalı değer uyarısı, düzenleme; iOS bekliyor; PR incelemesi bekliyor, T2.1 PR'ının üstüne açıldı), T2.1 (konum izni servisi, açık rıza paneli ve elle konum girişi hazır; testler yeşil; Android/Expo Go 2026-12-04 T2.2 ekranlarıyla doğrulandı, iOS bekliyor; PR incelemesi bekliyor, T4.1 PR'ının üstüne açıldı), T4.1 (referans içerik: sunucuda sürümlü tek esnek tablo + `reference-content` fonksiyonu (manifest, içerik), telefonda önbellek ve her başarılı senkrondan sonra sürüm kontrolü; testler yeşil, yerel Supabase'de uçtan uca denendi; PR incelemesi bekliyor. Gerçek içerik T4.2'de), T1.8 (ilk açılış: işletme adı → ilk arılık → bildirim izni, kaldığı adımdan devam; `main`'de; Android/Expo Go 2026-12-01 doğrulandı, iOS bekliyor), T1.9 (ayarlar sekmesi, senkron durum ekranı ve sekmelerin başlığındaki senkron şeridi hazır; `main`'de; Android/Expo Go 2026-12-01 doğrulandı: çevrimdışı şeridi ve ağ gelince kendiliğinden senkron, iOS bekliyor), T1.7 (telefon + SMS koduyla giriş ve oturum kapısı, `main`'de; Android/Expo Go 2026-12-01 yerel test numarasıyla doğrulandı: giriş, çıkış ve yeniden girişte ilk açılışın atlanması; iOS bekliyor. **Yerel test numarası (2026-12-03):** Supabase CLI açık bir SMS sağlayıcısı olmadan telefonla girişi kapattığı için `config.toml`'da `[auth.sms.twilio] enabled = true` yapıldı; SID ve anahtar `env(...)` ile git'e girmeyen `supabase/.env.local`'dan ya da ortamdan okunur (`.env.example` → `SUPABASE_AUTH_SMS_TWILIO_*`). Değer verilmese de test numarası çalışır (SMS gönderilmez); `supabase db start` + `supabase test db` (CI) değişmedi. Dev'de Phone girişi ve SMS sağlayıcısı panelden açılmalı), T1.6 (push/pull/koordinatör + senkron durumu, `main`'de; ek: yerel kayıttan 3 sn sonra kendiliğinden senkron (PR incelemesi bekliyor); Android/Expo Go 2026-12-01 doğrulandı: işletme ve arılık yerel Supabase'e ulaştı, ağ gelince senkron kendiliğinden tetiklendi; iOS bekliyor), T0.8 (tasarım onaylandı ve işlendi: `docs/tasarim/` → `src/theme/*` (bal sarısı/kestane, IBM Plex Sans, 60 dp kontroller), on saha bileşeni ve sekme/şerit görünümü tasarıma göre; testler yeşil; Android/Expo Go 2026-12-01 görüldü, MOBILE-DESIGN.md'deki cihaz kontrolleri ve iOS bekliyor), T1.4 (`main`'de; Android/Expo Go 2026-12-01 açılışta migration doğrulandı, iOS bekliyor), T0.5 (eas.json + app.config.ts hazır; Expo/Apple/Google hesapları ve K2 en sona bırakıldı), T0.7 (kod hazır; Sentry etiket filtresi hesap açılınca doğrulanacak), T0.6 (GitHub ayarları tamam: `main` korumalı ve 6 kontrol zorunlu, `dev`/`prod` Environments ve Supabase gizli değerleri kurulu, `prod` onaya bağlı. 2026-11-22: "hono" yükleme hatası #18 ile giderildi (`config.toml`'da fonksiyon başına `import_map = "./functions/deno.json"`); Deploy Supabase dev işi yeşil: migration'lar (RLS dahil), `health` ve `sync` dev'de, `health` 200. Prod işi 2026-12-03'te onaylanıp yeşil bitti: prod'da `health` 200, `sync` oturumsuz 401). E-postayla giriş (2026-12-07): dev/prod panelinde Email şablonları ve SMTP (Eymen) bekliyor; telefon/SMS ve Twilio artık gerekmiyor
- **Sesli not (2026-12-07, `eymen/ui-polish`)**: arılık, kovan ve kraliçe formlarının not alanında mikrofon düğmesi; söylenenler Türkçe (tr-TR) yazıya çevrilip notun sonuna eklenir (`expo-speech-recognition` → `src/services/speech`, her feature'da `useNoteDictation`, `TextField` `action`). Ses kaydedilmez. Yerel modül olduğu için **Expo Go'da ve web'de düğme görünmez**; denemek için geliştirme derlemesi gerekir (`npx expo run:android` ya da EAS development build). Telefonun Türkçe dil paketi yoksa tanıma internet ister. Testler yeşil, cihazda denenmedi. İleride T3.1 denetim formunda "kovan 12, ana görüldü, 6 çerçeve" gibi cümleden alanları doldurma eklenebilir.
- **Tasarım v4 "Bal, cam" (2026-12-09, Eymen)**: renkler tatlı bal sarısı ve krem, yazı tipi Schibsted Grotesk (`@expo-google-fonts/schibsted-grotesk`, PT Sans/PT Serif kaldırıldı); sekme çubuğu yüzen cam (`GlassTabBar`), sekme başlığı yarı saydam cam (`headerTransparent`), Arılıklar'da yüzen "Arılık ekle" (`FloatingButton`). Cam yüzey `GlassSurface`: iOS'ta `expo-blur` (yeni paket, Eymen istedi), Android'de neredeyse opak düz renk. Sekme ekranları üstte başlık (`HeaderHeightContext`), altta `TAB_BAR_CLEARANCE` kadar boşluk bırakır. Testler yeşil; **iOS ve Android'de denenmedi** (bulanıklık, çubuğun güvenli alanla yerleşimi, uzun listede son öğenin görünmesi bakılmalı). Kararlar `docs/tasarim/MOBILE-DESIGN.md` → "Tasarım v4".
- **Tasarım v5 "Petek ve cam" (2026-12-23, Eymen)**: petek altıgenleri, buzlu cam kartlar, hap düğmeler, petek desenli zemin ve küçük süs animasyonları; yazı tipi Fredoka (başlık) + Nunito (gövde). Yeni paketler (Eymen tasarımı onayladı): `react-native-svg` (altıgen ve desen; Expo 58'in önerdiği 15.16.0), `@expo-google-fonts/fredoka`, `@expo-google-fonts/nunito`; `@expo-google-fonts/schibsted-grotesk` kaldırıldı, `npm install` gerekir. Animasyonlar `Animated` ile, "hareketi azalt" açıksa kapalı. Testler yeşil; **iOS ve Android'de denenmedi** (altıgenlerin çizimi, cam kartların okunurluğu, animasyonların akıcılığı bakılmalı). Kararlar `docs/tasarim/MOBILE-DESIGN.md` → "Tasarım v5".
- **T2.6 kovan taşıma (2026-12-23, Eymen/Claude; Eymen'in kararıyla Faruk'tan alındı)**: kovan listesinde seçim çubuğuna "Başka arılığa taşı" eklendi; seçilen kovanlar (tek ya da toplu) `hives/relocate?ids=…` ekranında hedef arılık ve isteğe bağlı notla taşınır. Taşıma kaydı ve kovanın arılık güncellemesi `RelocationRepository.relocate` içinde **tek transaction'da**, ikisi birlikte kuyruğa alınır; kovanlardan biri silinmiş ya da başka arılığa geçmişse hiçbiri taşınmaz. Hedefte zaten olan kovanlar atlanır. Testler yeşil, PR incelemesi bekliyor; Android ve iOS'ta denenmedi. Kovan detayından tek kovan taşıma T3.6 ile eklenecek; taşıma geçmişini gösteren ekran yok (kayıtlar `relocations`'ta, T3.6 kovan detayında gösterilebilir).
- **T2.7 QR etiket PDF'i (2026-12-23, Eymen/Claude; Eymen'in kararıyla Faruk'tan alındı)**: kovan listesinde seçim çubuğuna "QR etiket" eklendi (yanında "Taşı"); `hives/qr-print?ids=…` ekranı ilk etiketin önizlemesini, etiket boyunu (büyük: A4'te 2 × 4, küçük: 3 × 7 = 63,5 × 38,1 mm hazır etiket kâğıdı) ve sayfa sayısını gösterir. "PDF oluştur ve paylaş" etiketleri HTML olarak çizer, `expo-print` ile A4 PDF'e çevirir ve `expo-sharing` ile paylaşım penceresini açar (yazıcı, WhatsApp, Drive). QR içeriği `aricikovantakip://hive/<kimlik>`: etikete her zaman mağaza şeması yazılır, okurken dev/test şeması da kabul edilir (`parseQrPayload`, T2.8 kullanacak). **Yeni paketler** (Eymen 2026-12-23'te onayladı): `expo-print`, `expo-sharing` (Expo SDK paketleri, Expo Go'da çalışır), `qrcode` (saf JS, SVG üretir) + `@types/qrcode`; `npm install` gerekir. Testler yeşil; Android ve iOS'ta denenmedi, gerçek yazıcıda ve telefon kamerasıyla okunurluk denenmedi.
- **T3.1 hızlı denetim formu (2026-12-23, Eymen/Claude)**: `inspections/[hiveId]/new` ekranı; bölümler ayrı bileşen (`FrameCounterSection`, `QueenStatusSection` (kraliçe durumu + koloni huyu), `VarroaCalculatorSection`, `NotesSection` (sesli not)), durum `useInspectionForm`'da, doğrulama ve kayıt `InspectionService`'te. Varroa oranı `src/domain/inspection/varroa-rate.ts` (yüz arıda akar; %2 altı düşük, %2–3 izlenmeli, %3+ yüksek). Yıkama/pudra şekerinde örnek sayısı 300 önerilir; yapışkan tablada oran hesaplanmaz. Boş form kaydedilmez. Ekrana giriş kovan detayından (T3.6) verilecek. Testler yeşil; Android ve iOS'ta denenmedi.
- **T3.3–T3.5 ilaçlama, besleme, bal sağımı (2026-12-23, Eymen/Claude; üçü paralel yazıldı)**: üç ekran da `?ids=` ile bir ya da birçok kovana tek transaction'da (`createMany`) kayıt açar; tarih GG.AA.YYYY, varsayılan bugün, gelecek tarih reddedilir; notlarda sesli yazma. **İlaçlama** (`treatments/new`): ürün `treatment_products` referans tablosundan (`data.name`, `data.withdrawalDays`; **T4.2 bu adları kullanmalı** ya da `TreatmentService.toProducts` uyarlanmalı), tablo yokken serbest ürün adı + elle arınma günü; önizleme "Bal hasadı şu tarihe kadar yapılmamalı" (`src/domain/treatment/withdrawal-period.ts`: bitiş günü + arınma günü dahil; bitmemişse başlangıçtan alt sınır). **Besleme** (`feedings/new`): besin tipi zorunlu (varsayılan yok), birim besine göre (şurup L, diğerleri kg; değiştirilebilir), toplam "12 kovan × 1,5 L = 18 L" (`src/domain/feeding/feeding-amount.ts`). **Bal sağımı** (`harvests/new`): kg ve/veya çerçeve; arınma süresindeki kovan için `WithdrawalConflictAlert` (ürün, en erken sağım günü; süren ilaç "önce bitiş tarihini gir"); "Yine de kaydet" yalnızca çakışan kovanlarda `withdrawalWarningAcknowledged = true` (`src/domain/harvest/withdrawal-conflict.ts`: ilk güvenli gün = bitiş + arınma + 1; 0 günlük ilaçta da ilaç günleri çakışır). Ekranlara giriş kovan detayından (T3.6). Testler yeşil; Android ve iOS'ta denenmedi.
- **T3.6 kovan detayı ve T3.7 arılık özet paneli (2026-12-23, Eymen/Claude; paralel yazıldı)**: kovan listesinde karta basınca artık **kovan detayı** (`hives/[id]`) açılır: özet kartı (numara, ad, arılık, durum, kraliçe diski ve yaşı, son denetim, süren arınma uyarısı), hızlı eylemler (Denetle, İlaçla, Besle, Bal sağ, Taşı, QR etiket, Kraliçe) ve tüm kayıtların zaman çizelgesi (olay tipi başına ayrı öğe bileşeni; birleştirme ve sıralama `HiveTimelineService`'te: gün, sonra yazılma zamanı). Arılık detayında "Özet panel" (`apiaries/[id]/dashboard`): istatistik kartları (aktif kovan, son 14 günde denetlenen/denetlenmeyen, arınmadaki kovan, bu yılın balı, ortalama varroa) ve uyarılar (kraliçesiz, yüksek varroa, kraliçe görülmedi, 21+ gün denetlenmeyen, arınmada); her kartın kendi hook'u var, `WeatherCardSlot` T5.2'yi bekliyor (`children` alır). Ek dosyalar: `src/domain/apiary/{apiary-stats,apiary-alerts}.ts`, `src/features/hive/components/{QueenDisc,timeline/TimelineEntry}.tsx`, `src/test-utils/{hive-timeline-mock,apiary-dashboard-mock}.ts`; `InspectionRepository`, `TreatmentRepository`, `HarvestRepository`'ye `watchByBusiness`. Testler yeşil; Android ve iOS'ta denenmedi.
- **T2.8 QR tarayıcı (2026-12-23, Faruk/Claude; Eymen ertelemişti, Faruk'un isteğiyle öne alındı)**: Ana Sayfa, Arılıklar ve kovan listesindeki (2026-12-26) "QR okut" `scanner` ekranını açar; kovan etiketi okununca kovanın ekranı tarayıcının yerine açılır (kovan detayı, `hives/[id]`). Çevrimdışı çalışır. Başka uygulamanın QR'ı, kayıtlarda olmayan / başka işletmeye ait / silinmiş kovan ve açılamayan kamera için ayrı mesaj var; hatadan sonra "Tekrar okut"a basılana kadar yeni kod işlenmez. Kamera izni ekran açılınca açıklamayla istenir, kapalıysa ayarlara yönlendirilir. **Yeni paket**: `expo-camera` (Expo SDK paketi; `npm install` gerekir, kurulu geliştirme derlemesi varsa yeniden derlenmeli). Testler yeşil, PR incelemesi bekliyor; Android ve iOS'ta denenmedi. **Eksik**: etiket telefonun kendi kamerasıyla okutulursa uygulama açılır ama `hive/<kimlik>` adresinin rotası olmadığı için kovana gitmez.
- **T3.2 toplu denetim (2026-12-23, Eymen/Claude)**: arılık sayfasındaki "Toplu denetim" `inspections/session?apiaryId=…` ekranını açar; arılığın aktif kovanları numara sırasıyla gezilir (ilerleme çubuğu, önceki/sonraki, "Bu kovanı atla", "QR ile kovan seç"). Form T3.1'in bölümleridir; "Kaydet ve sıradakine geç" denetimi oturumun `sessionId`'siyle yazar ve bekleyen bir sonraki kovana geçer (sonda başa döner). QR tarayıcı `scanner?purpose=session` ile açılır, okunan kovanla `dismissTo` ile denetime döner; oturumda olmayan kovan için uyarı. Oturum durumu `inspectionSessionStore`'da (telefonda `expo-sqlite/kv-store`, zod ile doğrulanır; sunucuya gitmez), uygulama kapanıp açılınca kaldığı kovandan sürer; aynı arılıkta yeniden başlatmak sürdürür, başka arılıkta başlatmak öncekinin yerine geçer. "Bitir ve özeti gör" → `inspections/summary`: denetlenen/atlanan/bakılmayan sayıları, her kovanın yavrulu çerçeve, kraliçe ve varroa satırı; kraliçesiz ya da yüksek varroa turuncu kenarlı; "Denetimi bitir" oturumu siler ve arılığa döner. Dosya listesi dışında: `InspectionService.create`'e `sessionId` seçeneği, `useInspectionForm`'a `sessionId`/`onSaved` ve kovan değişince formun boşalması, `ScannerScreen` + `app/scanner.tsx` (`purpose`), `ApiaryDetailScreen` düğmesi. Testler yeşil, **cihazda denenmedi**.
- **Doğrulama skill'i ve proje belgeleri (2026-12-24, Claude)**: `.claude/skills/verify/SKILL.md` (CI'daki 6 kontrolün yerel komutları, değişikliğe göre ek kontroller, web önizleme, cihaz listesi, rapor biçimi), `docs/PRODUCT.md`, `docs/DESIGN.md`, `docs/SECURITY.md`; README ve CLAUDE.md'de bağlantı. Yalnızca doküman; kod değişmedi. Web önizleme (2026-12-24): `npm run web` ve `expo export --platform web` derleniyor; **sayfanın tarayıcıda çizildiği henüz görülmedi** (Claude'un bulut ortamında tarayıcı yok).
- **T4.4 kural motoru ve T4.2 içerik seed'leri (2026-12-24, Eymen/Claude; paralel yazıldı)**: `src/domain/calendar/` altında saf, `Clock` enjekteli kural motoru (`createRuleEngine(rules, clock).run(input)`; doğrulama, hata yalıtımı, sıralama ve `dedupKey` ile tekilleştirme); kayıt `rules/index.ts` şimdilik boş. `src/domain/reference/` altında iklim profili (81 il profillerin içinde), nektar akışı ve ilaç ürünü zod şemaları; `supabase/seed/reference/*.sql` `docs/icerik/*.csv`'den `scripts/generate-reference-seeds.mjs` ile üretilir ve testle şemalara karşı doğrulanır (9 profil, 26 akış, 11 ürün). Seed'ler geçici bir Postgres'te denendi (tekrar çalıştırınca sürüm artmaz). İlaçlamada arınma süresi artık yalnızca doğrulanmış üründe forma kopyalanır (Rulamit-Va'nın 30 günü ikincil kaynaktan, elle girilir). Typecheck, lint ve testler yeşil; cihazda denenmedi. İçerik dev/prod'a henüz gitmiyor (T4.2 Notlar).
- **T5.1 `weather-forecast` (2026-12-24, Eymen/Claude)**: `supabase/functions/weather-forecast` route → servis (tahmin + önbellek) → sağlayıcı (`open-meteo`, kayıtla seçilir) / repository; `weather_cache` migration'ı ve pgTAP testi. Önbellek süresi `WEATHER_CACHE_TTL_MINUTES` (varsayılan 60), sağlayıcı `WEATHER_PROVIDER` (varsayılan `open-meteo`); ikisinin de varsayılanı olduğu için dev/prod'da ayar gerekmez. Önbellek tablosu yalnızca sunucu anahtarıyla yazılır (Eymen onayladı). Deno testleri yeşil; gerçek Open-Meteo çağrısı ve dev'e yükleme denenmedi. İstemci tarafı T5.2.
- **T4.5 MVP kural seti (2026-12-24, Eymen/Claude; üç grup paralel yazıldı)**: `src/domain/calendar/rules/` altında 13 kural, her biri ayrı dosya ve testle; kayıt `rules/index.ts`. `RuleContext`'in referans tipleri artık T4.2 şemaları (`ReferenceEntry<T>`); ortak mevsim ve tarih hesabı `src/domain/calendar/season.ts`; test kurucuları `src/test-utils/rule-fixtures.ts`; metinler `tr.json` → `calendar.rules.*`. Kurallar henüz görev üretmiyor ve ekranda görünmüyor: T4.6 (görev üretim servisi) ve T4.7 (takvim ekranı) bekleniyor.
- **T4.6 görev üretim servisi (2026-12-24, Eymen/Claude)**: `src/services/calendar/TaskMaterializerService.ts` + saf uzlaştırma `src/domain/calendar/task-dedup.ts`. Görev tablosuna öneri alanları eklendi (sunucu migration'ı, yerel `drizzle/0002_task_recommendation.sql`, varlık şeması); Faruk'un veri katmanında küçük değişiklik: `src/data/db/schema/tasks.ts` ve testleri. Sunucu migration'ı ve pgTAP testi geçici bir Postgres 16'da denendi (9/9); yerel migration testlerde bellek içi SQLite'ta uygulanıyor. **Telefonda denenmedi**: güncellemeden sonra uygulamanın açılıp yerel veritabanı geçişini yaptığı Android'de ve iOS'ta doğrulanmalı.
- **2026-12-25 ekransız işler (PR 53–61, Eymen/Claude; paralel yazıldı, arayüz Eymen'in isteğiyle bekliyor)**: hepsinde testler yeşil, **hiçbiri telefonda denenmedi**; ayrıntılar görevlerin Notlar satırında.
  - **T5.5 push belirteci** (PR 53): `push_tokens` tablosu + RLS + pgTAP, `push-tokens` fonksiyonu (kayıt ve silme ayrı route), `PushNotificationService` girişte kaydeder, çıkıştan önce siler. Paket zaten vardı (`expo-notifications`, T1.8). Belirteç için EAS proje kimliği (`EAS_PROJECT_ID`, T0.5) gerekir; yoksa kayıt atlanır.
  - **T6.6 CSV dışa aktarma** (PR 54): `src/domain/export/csv-format.ts` (Türkçe Excel biçimi, CSV enjeksiyonuna karşı önlem) ve `CsvExportService` (beş veri kümesi, arılık ve tarih süzgeci). **Yeni paket**: `expo-file-system`. Ekran yok.
  - **T5.4 görev hatırlatmaları ve T5.7 arka plan koordinatörü** (PR 55, 60, 61): `LocalNotificationService` günde tek hatırlatma kurar (varsayılan 08:00, sessiz saat 22:00–07:00, 30 gün ileriye); oturuma bağlı. Arka plan zinciri senkron → hava → takvim görevleri → hatırlatmalar; işletim sistemine `arici-background-refresh` adıyla en az 6 saatte bir kaydedilir. **Yeni paketler**: `expo-background-task`, `expo-task-manager`. Takvim görevleri bu arka plan çalışmasında da üretilir (T4.7'den beri ayrıca Takvim ya da Ana Sayfa açılınca, uygulama öne gelince ve senkrondan sonra). **Ayar ekranı** (2026-12-25, Faruk/Claude): Ayarlar → Bildirimler (hatırlatma anahtarı ve saati, sessiz saatler, telefon izni); ilk açılışta izin verilince hatırlatmalar hemen kurulur. Testler yeşil, **telefonda denenmedi**.
  - **T7.2 çevrimdışı ve iki cihaz senaryoları** (PR 56): `src/services/sync/__scenarios__/` sahte sunucuya karşı; senkron kodu değişmedi. Cihazda elle bakılacak 5 adım `docs/test-plans/offline.md`'de.
  - **T4.3 içerik geri bildirimi** (PR 57): `content_feedback` tablosu, `content-feedback` fonksiyonu, telefonda kuyruk (`drizzle/0003_content_feedback_queue.sql`) ve `ContentFeedbackService`. Arıcıdan itiraz edilen öneri, neden, not ve iklim profili kodu toplanır (konum gönderilmez). Düğme ve form takvim ekranıyla gelecek.
  - **T6.5 hesap silme** (PR 58): `delete-account` fonksiyonu (`createServiceClient`, Eymen onayı) ve `AccountDeletionService` (sunucuda sil → yerel veriyi temizle → yerel çıkış). Onay ekranı sonradan eklendi; RevenueCat'te silmede SDK anonime döner (PR 72), müşteri kaydı sunucuda silinmez.
  - **T5.2 istemci hava servisi (ekransız) ve T5.3 hava kuralları** (PR 59, 61): `ClientWeatherService` (son tahmin telefonda saklanır, çevrimdışıyken son tahmin kalır), `computeWeatherSignals` ve dört hava kuralı (kovan açmayı ertele, don, sıcak, rüzgâr; eşikler uzman incelemesi bekliyor).
  - **T5.2 hava kartı ve hava ekranı** (2026-12-25, Faruk/Claude): arılık özet panelinde hava kartı, basınca `weather/[apiaryId]` (şu an, 24 saat, günlük tahmin, elle yenileme, Open-Meteo kaynağı); çevrimdışıyken son tahmin güncellenme zamanıyla görünür. Testler yeşil, **telefonda denenmedi**; `weather-forecast` dev'e yüklenene kadar kart "alınamadı" der.
- **Expo Go'da açılış hatası (2026-12-25, Claude)**: Android'deki Expo Go'da `expo-notifications`'ın belirteç dinleyicisi SDK 53'ten beri hata fırlatıyor; T5.5'ten sonra bu, oturum servisinin ilk kurulumunda (ilk ekran) fırlıyordu. Artık Android'deki Expo Go'da push dinleyicisi eklenmiyor ve kayıt atlanıyor (`remotePushAvailable`, `src/services/notifications/index.ts`); yerel hatırlatmalar Expo Go'da da çalışır. Testli; telefonda denenmedi.
- **T4.7 takvim ekranları (2026-12-25, Faruk/Claude)**: dördüncü sekme Takvim (gün, hafta, ay, yıl; günü geçen görevler hep üstte), görev detayı (`tasks/[id]`: tamamla, 1/3/7 gün ertele, öneriyi kapat, geri al; T4.3 geri bildirim paneli burada bağlandı) ve Ana Sayfa'da bugünün görevleri. Görevler artık Takvim ya da Ana Sayfa açılınca, uygulama öne gelince ve başarılı senkrondan sonra da üretilir. Testler yeşil, **telefonda denenmedi**; çok kovanlı işletmede sekme geçişinin akıcılığı ölçülmedi.
- **Sahipsiz beş iş (2026-12-25, Eymen/Claude; Faruk'un listesinden, Eymen'in kararıyla Eymen'de; dört alt ajan paralel yazdı)**: (1) süren ilaçlamaya sonradan bitiş tarihi (`treatments/[id]/end`; zaman çizelgesinden ve bal sağımı uyarısından açılır; T3.3 Notlar), (2) kovan listesinin seçim çubuğunda toplu "Besle" ve "İlaçla" (T3.4 Notlar), (3) T6.5 hesap silme onay ekranı (Ayarlar → "Hesabı sil"; silmede hatırlatmalar ve arka plan görevi de kaldırılıyor), (4) T6.6 dışa aktarma ekranı (Ayarlar → "Verileri dışa aktar"), (5) T4.3 `FeedbackButton` + `FeedbackModal` (takvim ekranı olmadığı için henüz bağlı değil). Testler ve Android paketi yeşil; **hiçbiri telefonda denenmedi**.
- **2026-12-25 ikinci tur (PR 66–72, Eymen/Claude; paralel yazıldı, hepsi ekransız)**: testler yeşil, **hiçbiri telefonda denenmedi**; ayrıntılar görevlerin Notlar satırında.
  - Aynı gün Faruk'un ekranları da girdi (PR 63–65, telefonda denenmedi): T5.2 hava kartı ve hava ekranı, T5.4 Ayarlar → Bildirimler (hatırlatma saati, sessiz saatler, izin kartı), T4.7 takvim sekmesi ve görev detayı; ayrıntılar ayrı maddelerde ve görevlerin Notlar satırında.
  - **T7.5 mağaza metinleri** (PR 66): `store/` altında App Store ve Play Türkçe metin taslakları, gizlilik / veri güvenliği cevapları ve ekran görüntüsü listesi. K1, K2, K4 ve gizlilik URL'si gibi boşluklar `store/README.md`'de; formlar abonelik ve hava push'u gelince yeniden okunmalı.
  - **T7.8 izleme** (PR 67): `docs/runbooks/` olay rehberleri ve kurulacak alarmların listesi. Sentry hesabı, alarmlar ve log drain kararı Eymen'de.
  - **T6.1 abonelik servisi** (PR 68, 72): `SubscriptionService` + `subscriptionStore`, RevenueCat SDK'sı (`react-native-purchases` ~12.5.1, **yeni paket**, Eymen onayladı; `npm install` ve yeniden derleme gerekir) yalnızca `src/services/subscription` içinden (lint kuralı). Açık anahtarlar `EXPO_PUBLIC_REVENUECAT_IOS_KEY` / `_ANDROID_KEY`; **yoksa uygulama ücretsiz planla çalışır**. PR 72: girişte RevenueCat'e Supabase kullanıcı kimliğiyle girilir, çıkışta ve hesap silmede anonime dönülür; `getQuotaLimitService()` "Pro mu" bilgisini bu servisten, kovan sayısını telefondan alır. RevenueCat hesabı, mağaza ürünleri, `pro` yetkisi ve anahtarlar Eymen'de.
  - **T7.1 uçtan uca akışlar** (PR 70): `e2e/` altında Maestro akışları (giriş, onboarding, kovan ekleme, toplu denetim), yerel Supabase + Mailpit'e karşı. Henüz emülatörde koşturulmadı, CI'da yok.
  - **T6.2 kovan sınırı ve webhook** (PR 71): `entitlements` + `quota_settings` tabloları, sunucuda `hives_enforce_quota` (sync/push'ta `quota_exceeded`, istemci tekrar dener), `revenuecat-webhook` fonksiyonu (`REVENUECAT_WEBHOOK_AUTH` gizli değeri panelde tanımlanmalı), `QuotaLimitService`. **Sınır K1 kararına kadar kapalı.**
  - **T5.6 hava uyarıları** (PR 69): `weather-alerts` fonksiyonu ve her gün 18:00'de çalışan `pg_cron` işi; merge sonrası dev/prod'da `CRON_SECRET` ve Vault sırları panelden girilmeli (PR açıklaması).
- **Dev'e yükleme (2026-12-25)**: "Deploy Supabase" işi 2026-12-07'deki çalıştırmanın **prod onayını** bekliyor (Actions → Deploy Supabase, çalıştırma 47724421262); aynı gruptaki sonraki yüklemeler bu yüzden başlamadı. Dev'e en son 2026-12-07'de yüklendi: o tarihten sonraki migration'lar (`weather_cache`, görev öneri alanları, `push_tokens`, `content_feedback`) ve fonksiyonlar (`weather-forecast`, `push-tokens`, `content-feedback`, `delete-account`) dev'de yok. Eymen eski çalıştırmanın prod adımını onaylar ya da reddederse sıradaki yükleme dev'e başlar.
- **Yeni diller ve ülkeler önerisi (2026-12-26, Faruk/Claude)**: 7 dil ve 8 ülke; takvim ve ilaç bilgisi her ülkeye uyarlanır, İran ve Çin şimdilik kapsam dışı (Faruk). Gerekçe ve kaynaklar `docs/DIL_ONERISI.md`'de, görevler Faz 8'de. Yalnızca belge; **Eymen K6'yı onaylamadan kod yazılmaz**.
- **Sıradaki görev**: Faruk'un yeni Android test planı (Expo Go açılışı, yerel veritabanı geçişi, önceki testte sorun çıkan adımlar, T3.2 toplu denetim, `docs/test-plans/offline.md`'deki 5 adım, bugünkü yeni küçük ekranlar); T4.7 takvim, T5.2 hava ve T5.4 bildirim ayarları ekranlarının PR incelemesi (Eymen) ve cihaz denemesi (Faruk); T4.8 sorumluluk reddi (Faruk; onay metni kararı bekliyor); K1 kararı (fiyat ve ücretsiz kovan sınırı; T6.1 ve T6.2 hazır, sınır kapalı), sonra T6.3 paywall (Faruk) ve kovan ekleme akışının `QuotaLimitService`'e bağlanması
- **Tasarım kararı**: Tasarımın kaynağı `docs/tasarim/` (MOBILE-DESIGN.md kararlar, prototip.html bütün değerler ve ekranlar, TASARIM_BRIFI.md brif). Değerler `src/theme/*.ts`'de; yeni ekranlar prototipteki düzene ve bileşenlere göre yapılır, karar değişirse önce MOBILE-DESIGN.md güncellenir.

---

## Açık Kararlar
- **K1** Pro fiyatı (TL karşılığı, aylık/yıllık) ve ücretsiz kovan limiti (varsayım: 5 kovan). → T6.1'den önce.
- **K2** Bundle ID / package name'deki şirket adı, Apple Developer ve Google Play hesap türü. → T0.5'ten önce.
- **K3** Open-Meteo ticari abonelik planı (veya MET Norway Locationforecast yedek adaptörü). → T7.7'den önce.
- **K4** KVKK yurt dışına aktarım (Supabase AB bölgesi) için hukuki görüş. → T6.4'ten önce.
- **K5** Beta arıcı grubu (en az 12 kişi). → T4.3 ve T7.6'dan önce.
- **K6** Yeni diller ve ülkeler: hangileri, ne zaman, ülkenin arılığa nasıl yazılacağı, içeriği hazır olmayan ülke, çeviri ve ilaç onayı (`docs/DIL_ONERISI.md`). Eymen'in onayı bekleniyor. → T8.1'den önce.

---

## Faz Özeti
| Faz | Ad | Görev |
|---|---|---|
| 0 | Proje Kurulumu ve Modüler Temel | 8 |
| 1 | Veri Katmanı, Modüler Senkron ve Kimlik | 9 |
| 2 | Arılık, Kovan, Kraliçe, Taşıma, QR | 8 |
| 3 | Saha Denetimi ve Modüler Form Ekranları | 7 |
| 4 | Referans İçerik ve Takvim Motoru | 8 |
| 5 | Hava Durumu Servisleri ve Bildirimler | 7 |
| 6 | Abonelik, Hukuki, Hesap ve Rota Yönetimi | 6 |
| 7 | Kalite, Beta ve Eş Zamanlı Yayın | 8 |
| 8 | Yeni Diller ve Ülkeler (öneri, K6 bekliyor) | 5 |
| | **Toplam** | **66** |

---

## Faz 0: Proje Kurulumu ve Modüler Temel

### Görev T0.1: Expo projesi, modüler klasör iskeleti ve repo
- **Açıklama**: `arici-kovan-takip/` içinde TypeScript strict modunda Expo Router projesi açılır. §1.3 ve §1.5'teki klasör iskeleti boş `.gitkeep` dosyalarıyla kurulur. Private GitHub reposu açılır.
- **Dosyalar**: `app/_layout.tsx`, `app/(auth)/_layout.tsx`, `app/(tabs)/_layout.tsx`, `app/(tabs)/index.tsx`, `src/features/home/screens/HomeScreen.tsx`, `tsconfig.json`, `.gitignore`, `.gitattributes`, `README.md`, `CLAUDE.md`, `TODO.md`
- **Bağımlılıklar**: Yok
- **Kabul Kriterleri**:
  - [ ] `strict` ve `noUncheckedIndexedAccess` açık; `@/` yol takma adı `src/`'yi gösterir
  - [ ] `app/(tabs)/index.tsx` yalnızca `<HomeScreen />` render eder; ekran içeriği `src/features/home/screens/` altındadır
  - [ ] Klasör iskeleti §1.3 ve §1.5 ile birebir aynıdır
  - [ ] `.gitignore` şunları içerir: `.env*.local`, `supabase/.temp/`, `supabase/.branches/`, `ios/`, `android/`, imza/anahtar dosyaları (`*.jks`, `*.keystore`, `*.p8`, `*.p12`, `*.mobileprovision`, `credentials.json`)
  - [ ] `.gitattributes` satır sonlarını LF'e sabitler
  - [ ] Repo private; secret scanning ve push protection açık; `main` dalında force-push yasak
  - [ ] Uygulama Expo Go ile Android'de ve iOS'ta açılır (development build T0.5'te)

### Görev T0.2: Kod kalitesi ve katman import kuralları
- **Açıklama**: ESLint (flat config), Prettier, husky + lint-staged kurulur. §1.2 ve §1.4 tablolarındaki bağımlılık yönleri `eslint-plugin-boundaries` ile, §1.9 boyut sınırları `max-lines` ile zorlanır. Kurallar hem `src/`+`app/` hem `supabase/functions/` için geçerlidir.
- **Dosyalar**: `eslint.config.js`, `.prettierrc`, `.husky/pre-commit`, `package.json` (`lint`, `format`, `prepare` script'leri), `docs/lint-violations/` (yalnızca doğrulama için, commit'lenmez)
- **Bağımlılıklar**: T0.1
- **Kabul Kriterleri**:
  - [x] Aşağıdaki her ihlal için örnek dosya lint hatası verir:
    - `app/**` → servis, hook, repository veya bileşen importu (yalnızca Screen serbest)
    - Component → servis veya repository importu
    - Hook → repository veya `data/db` importu
    - `src/domain/**` → React, React Native, Expo, `data/**` veya `services/**` importu
    - Backend `routes/**` → `repositories/**`, `providers/**` veya `_shared/db` importu
    - Backend `services/**` → `_shared/http` importu (`Request`/`Response` bağımlılığı)
    - `_shared/**` → herhangi bir fonksiyon klasöründen import
  - [x] §1.9 boyut sınırları aşıldığında lint hatası verir
  - [x] Commit öncesi lint + format otomatik çalışır; repo klonlandığında hook'lar `prepare` ile kurulur

### Görev T0.3: Test altyapısı (frontend + backend)
- **Açıklama**: Jest iki proje olarak kurulur: `unit` (saf Node; `src/domain`, `src/lib`, servisler, repository'ler) ve `ui` (`jest-expo` + React Native Testing Library; bileşen, Screen, hook). Edge Function'lar için `deno test` kurulur. `Clock` soyutlaması eklenir.
- **Dosyalar**: `jest.config.js`, `src/lib/clock.ts`, `src/lib/clock.test.ts`, `src/test-utils/render.tsx`, `supabase/functions/deno.json`, `supabase/functions/_shared/clock.ts`
- **Bağımlılıklar**: T0.1
- **Kabul Kriterleri**:
  - [x] Servisler mock bağımlılıklarla saf Node ortamında test edilebilir (örnek servis testi)
  - [x] Bileşen ve Screen'ler RNTL ile izole render edilip test edilebilir (örnek test)
  - [x] `Clock`, `systemClock` ve test için `createFixedClock` mevcut; servislere enjekte edilebilir
  - [x] Kapsam eşikleri: `src/domain` ≥ %90, servisler ≥ %80 satır; eşik altında `npm run test:coverage` hata verir
  - [x] `npm run test:functions` → `deno test` ile backend testlerini çalıştırır

### Görev T0.4: Supabase ortamları ve modüler Edge Function şablonu
- **Açıklama**: Supabase yerel ortamı ve uzak `dev`/`prod` projeleri (Frankfurt, `eu-central-1`) kurulur. `_shared/` altyapısı ve şablon görevi gören `health` fonksiyonu §1.4 katmanlarıyla yazılır.
- **Dosyalar**: `supabase/config.toml`, `supabase/migrations/<zaman>_base_extensions.sql`, `supabase/tests/database/base_extensions_test.sql`, `supabase/functions/_shared/http/{router,response,errors,cors}.ts`, `_shared/validation/parse.ts`, `_shared/db/client.ts`, `_shared/config.ts`, `_shared/observability/logger.ts`, `supabase/functions/health/index.ts`, `health/routes/health.route.ts`, `health/services/health.service.ts`, `health/repositories/health.repository.ts`, `supabase/migrations/<zaman>_health_ping.sql` (veritabanı ping fonksiyonu), `health/tests/health.service.test.ts`, `health/tests/health.route.test.ts`, `.env.example`
- **Bağımlılıklar**: T0.1, T0.3
- **Kabul Kriterleri**:
  - [x] `health/index.ts` yalnızca router kurar ve `health.route.ts`'yi kaydeder
  - [x] `health.route.ts` iş mantığı içermez; `health.service.ts`'yi çağırır ve yanıtı `_shared/http/response.ts` ile döner
  - [x] Servis testi (mock `Clock`/DB ping) ve route testi (stub servis) `deno test` ile geçer
  - [x] Hatalar `_shared/http/errors.ts` ile tutarlı JSON biçiminde döner
  - [x] pgTAP testleri ve gerekli eklentiler etkin; `npm run db:start|db:stop|db:reset|db:test` çalışır
  - [x] Yerel, `dev` ve `prod`'da `GET /health` HTTP 200 döner
  - [x] Bağlantı bilgileri yalnızca git'e girmeyen `.env.local` içinde; repoda değersiz `.env.example`

### Görev T0.5: EAS yapılandırması ve mağaza hesapları
- **Açıklama**: `eas.json` içinde `development`, `preview` ve `production` profilleri tanımlanır. Ortama göre değişen ayarlar `app.config.ts` içinde okunur.
- **Dosyalar**: `eas.json`, `app.config.ts` (`app.json`'ın yerini alır), `app.config.test.ts`, `jest.config.js` (testi unit projesine ekler), `package.json` (`expo-dev-client`), `.env.example`
- **Not**: Uygulama kimliği K2 kapanana kadar geçicidir (`app.config.ts` → `BASE_APP_ID`); kimlik yayından sonra değiştirilemez.
- **Bağımlılıklar**: T0.1, K2
- **Kabul Kriterleri**:
  - [ ] Üç profil için EAS Build başarılı
  - [ ] Development build iOS ve Android'de açılıyor
  - [ ] Ortam değişkenleri ve servis anahtarları EAS secrets üzerinde; repoda gerçek değer yok

### Görev T0.6: Modüler CI hattı
- **Açıklama**: GitHub Actions iş akışları; her kontrol bağımsız bir job olarak koşar. `prod` ortamına deploy manuel onaya bağlıdır.
- **Dosyalar**: `.github/workflows/ci.yml`, `.github/workflows/deploy-functions.yml`, `.github/actions/setup/action.yml` (ortak Node kurulumu), `.github/pull_request_template.md`
- **Not**: Branch protection, Environments (`dev`, `prod`) ve gizli değerler GitHub ayarlarından elle kurulur; adımlar `deploy-functions.yml` başındaki yorumda.
- **Bağımlılıklar**: T0.2, T0.3, T0.4, T0.5
- **Kabul Kriterleri**:
  - [x] Ayrı job'lar: `lint`, `typecheck`, `test-unit`, `test-ui`, `test-functions` (deno), `test-db` (pgTAP)
  - [x] Her job sonucu PR'da ayrı raporlanır; `main`'e merge için tümünün geçmesi zorunlu
  - [x] GitHub Environments: `dev` (otomatik), `prod` (required reviewer) (dev'e otomatik yükleme 2026-11-22'de yeşil; prod'un ilk onaylı yüklemesi bekliyor)
  - [x] PR şablonunda "iOS'ta doğrulandı / Android'de doğrulandı / TODO.md güncellendi" kutucukları var

### Görev T0.7: Hata izleme ve modüler config yönetimi
- **Açıklama**: Sentry React Native SDK'sı kurulur. Ortam değişkenleri tek bir doğrulanmış config modülünden okunur. Hatalar katmanına göre etiketlenir.
- **Dosyalar**: `src/lib/config.ts`, `src/lib/observability/report.ts` (Sentry'den bağımsız bildirim sözleşmesi), `src/lib/observability/sentry.ts`, `src/lib/observability/withServiceErrors.ts`, `src/components/ui/ErrorBoundary/ErrorBoundary.tsx`, `app/_layout.tsx`, `app/(auth)/_layout.tsx`, `app/(tabs)/_layout.tsx`, `eslint.config.js` (rota → ErrorBoundary/observability istisnası), `jest.config.js`, `package.json` (`zod`, `@sentry/react-native`), `.env.example`, `supabase/functions/_shared/observability/logger.ts` (genişletme), `_shared/http/errors.ts`, `_shared/tests/logger.test.ts`
- **Not**: Kaynak haritası (source map) yükleme için `@sentry/react-native/expo` eklentisi Sentry hesabı açılınca (T7.8) `app.config.ts`'e eklenir.
- **Bağımlılıklar**: T0.5
- **Kabul Kriterleri**:
  - [x] `config.ts` ortam değişkenlerini zod ile doğrular; eksik değerde açılışta anlaşılır hata verir
  - [ ] Sentry'de `layer` etiketi (`screen` / `service` / `repository`) ve `feature` etiketi ile filtreleme yapılabilir (kod ve testler hazır; Sentry hesabı/DSN ile doğrulanacak)
  - [x] Her rota grubu `ErrorBoundary` ile sarılı
  - [x] Backend log'ları `function` ve `route` alanlarıyla yapılandırılmış JSON olarak yazılır

### Görev T0.8: Tasarım temeli, i18n ve ayrık saha bileşenleri
- **Açıklama**: Tema, i18n ve her biri kendi klasöründe duran saha modu bileşenleri oluşturulur.
- **Dosyalar**: `src/theme/{colors,spacing,typography,radius,index}.ts`, `src/i18n/index.ts`, `src/i18n/tr.json`, `src/lib/format.ts`, `src/components/ui/<Ad>/<Ad>.tsx` + `<Ad>.test.tsx` — AppText, Button, Card, ListItem, Stepper, SegmentedChoice, Chip, BottomSheet, EmptyState, OfflineBanner; ayrıca sabit metinlerin taşınması ve ortak bileşenlere geçiş için `src/components/ui/ErrorBoundary/ErrorBoundary.tsx`, `src/features/home/screens/HomeScreen.tsx`, `src/features/settings/components/{SyncBanner,SettingsMenuItem}.tsx` (artık `OfflineBanner` ve `ListItem` kullanıyor); tasarımın işlenmesi için `docs/tasarim/{MOBILE-DESIGN.md,prototip.html,TASARIM_BRIFI.md}`, `src/theme/FontGate.tsx` (IBM Plex Sans yükleme; kök `_layout.tsx` bununla sarılır, `eslint.config.js` route istisnası), giriş, ilk açılış ve ayarlar bileşen/ekranlarının stilleri, `src/test-utils/jest-setup-ui.ts` (ikon seti sahtesi) ve `jest.config.js`, `package.json` (`@expo-google-fonts/ibm-plex-sans`, `expo-font`, `expo-asset`), `.prettierignore`
- **Bağımlılıklar**: T0.1, T0.3
- **Kabul Kriterleri**:
  - [x] Her bileşen kendi dosyasında, tek sorumlulukta ve yalnızca props ile çalışır
  - [x] Metinler `tr.json`'dan okunur; sabit Türkçe metin yoktur
  - [x] Dokunma hedefleri ≥ 56 dp
  - [x] Her bileşenin RNTL rol tabanlı testi var
- **Notlar**: Değerler `docs/tasarim/prototip.html`'deki `:root` bloğundan alındı (Faruk 2026-11-24'te onayladı). Kalınlık `fontWeight` ile değil yazı tipi dosyasıyla verilir (`typography.ts`); yalnızca 400/600/700 dosyaları pakete girer. İkonlar Material Community Icons. Tema ve i18n düz modül olduğu için `render.tsx`'e sağlayıcı gerekmedi. Erişilebilirlik: `Stepper` ekran okuyucuda "ayarlanabilir" öğe, `SegmentedChoice` radyo düğmeleri, `Chip` seçili durumunu bildirir, `BottomSheet` açıkken arka planı gizler. Tasarımdaki kovan plakası, kraliçe diski, onay kutusu, anahtar ve uyarı kutusu ilgili özellik görevlerinde (T2.4, T2.5, T3.x) eklenecek. Cihazda doğrulanmayanlar (MOBILE-DESIGN.md): klavye açıkken düğme konumu, büyük yazıda sekme çubuğu, Android alt çubuk boşlukları, güneş altında okunurluk.

---

## Faz 1: Veri Katmanı, Modüler Senkron ve Kimlik

### Görev T1.1: Domain varlıkları ve modüler zod şemaları
- **Açıklama**: Her varlık ve zod şeması ayrı dosyadadır. Ortak değer nesneleri (ID, zaman damgası, senkron meta alanları) ayrı tutulur.
- **Dosyalar**: `src/domain/shared/{ids,timestamps,sync-meta,text}.ts`, `src/domain/entities/{business,apiary,hive,queen,inspection,treatment,feeding,harvest,relocation,task}.ts`, `src/domain/entities/index.ts`, her biri için `<varlık>.test.ts`, `src/test-utils/domain-fixtures.ts` (test örnek verileri)
- **Not**: Her varlık iki şema verir: `<varlık>Fields` (düz nesne; servisler `.omit()`/`.pick()` ile girdi şeması türetir) ve `<varlık>Schema` (alanlar arası kurallar eklenmiş tam doğrulama). Zaman damgaları saat dilimli ISO metni, takvim günleri `YYYY-MM-DD`; silme `deletedAt` ile yapılır.
- **Bağımlılıklar**: T0.3
- **Kabul Kriterleri**:
  - [x] Her varlık kendi dosyasında; tip `z.infer` ile şemadan türetilir
  - [x] Her şemanın geçerli/geçersiz örneklerle ayrı test dosyası var
  - [x] `src/domain` içinde UI veya veri katmanı importu yok (lint geçer)

### Görev T1.2: Supabase şeması ve `sync` Edge Function'ı
- **Açıklama**: Tablolar ayrı migration dosyalarında oluşturulur. LWW birleştirmesi atomik olsun diye SQL fonksiyonlarında (`sync_apply_changes`, `sync_changes_since`) yapılır; istemci bunlara `sync` Edge Function'ının iki route'u üzerinden ulaşır.
- **Dosyalar**: `supabase/migrations/<zaman>_sync_base.sql` (ortak `sync_seq` sırası ve tetikleyici), `supabase/migrations/<zaman>_create_<tablo>.sql` (tablo başına), `<zaman>_sync_functions.sql`, `supabase/tests/database/sync_test.sql`, `supabase/functions/sync/index.ts`, `sync/routes/push.route.ts`, `sync/routes/pull.route.ts`, `sync/services/sync-push.service.ts`, `sync/services/sync-pull.service.ts`, `sync/services/sync-protocol.ts` (protokol sürümü, tablo listesi, alan adı dönüşümü), `sync/repositories/sync.repository.ts`, `sync/tests/*.test.ts`, `supabase/functions/_shared/auth/require-user.ts` + `_shared/tests/{require-user.test,fake-jwt}.ts`, `supabase/config.toml` (`[functions.sync] verify_jwt = true`)
- **Not**: Tablolar RLS açık ve politikasız oluşturulur; T1.3'e kadar kullanıcılar hiçbir satırı okuyamaz/yazamaz (push `forbidden` döner). Pull imleci global `sync_seq`'tir; yazmalar işletme başına kilit aldığından numara sırası commit sırasıyla aynıdır. Cihaz saati sunucudan 10 dakikadan fazla ilerideyse satır `clock_skew` ile reddedilir.
- **Bağımlılıklar**: T0.4, T1.1
- **Kabul Kriterleri**:
  - [x] `POST /sync/push` ve `GET /sync/pull` ayrı route dosyalarındadır; ikisi de girdiyi zod ile doğrular
  - [x] Parti bölme, sürüm kontrolü ve hata eşleme servistedir; SQL çağrısı yalnızca `sync.repository.ts`'dedir
  - [x] LWW mantığı pgTAP ile; servisler ve route'lar `deno test` ile test edilmiştir

### Görev T1.3: RLS politikaları
- **Açıklama**: Her tablo için işletme bazlı politikalar ayrı migration dosyalarında yazılır. Kullanıcı istekleri Edge Function'larda kullanıcı JWT'li istemciyle yürütülür (service-role değil).
- **Dosyalar**: `supabase/migrations/<zaman>_rls_helpers.sql` (politikaların kullandığı `rls_owns_business`, `rls_apiary_in_business`, `rls_hive_in_business`), `supabase/migrations/<zaman>_rls_<tablo>.sql` (tablo başına), `supabase/tests/database/rls_<tablo>_test.sql`, `supabase/config.toml` (yerelde SMS ile kayıt ve test numarası, T1.7 için)
- **Bağımlılıklar**: T1.2
- **Kabul Kriterleri**:
  - [x] İşletmeler arası veri izolasyonu her tablo için pgTAP ile doğrulanmış
  - [x] `sync` fonksiyonu `_shared/db/client.ts`'deki kullanıcı istemcisini kullanır
- **Not**: Her tabloda okuma/ekleme/güncelleme politikası var, silme politikası yok (silme `deleted_at` ile). Alt kayıtların bağlı olduğu arılık/kovan başka işletmeye aitse yazma `42501` (`forbidden`, kalıcı red) ile reddedilir; bağlı kayıt henüz sunucuda yoksa RLS değil yabancı anahtar hatası (`23503` → `missing_parent`, istemci tekrar dener) döner. Başkasının kaydının kimliğiyle gönderim de `42501` alır, kayıt ezilmez.

### Görev T1.4: Yerel SQLite şeması (Drizzle)
- **Açıklama**: Drizzle şeması her tablo için ayrı dosyada tanımlanır; outbox tablosu dahil.
- **Dosyalar**: `src/data/db/client.ts`, `src/data/db/DatabaseGate.tsx`, `src/data/db/schema/{business,apiaries,hives,queens,inspections,treatments,feedings,harvests,relocations,tasks,outbox,sync_state}.ts`, `src/data/db/schema/columns.ts` (ortak sütunlar), `src/data/db/schema/index.ts`, `drizzle.config.ts`, `drizzle/` (üretilen migration'lar + `migrations.d.ts`), `babel.config.js` + `metro.config.js` (`.sql` migration dosyalarını pakete gömmek için), `src/test-utils/test-database.ts` (bellek içi test veritabanı), `app/_layout.tsx` (kök düzende `DatabaseGate`), `eslint.config.js` (rota → `DatabaseGate` istisnası)
- **Bağımlılıklar**: T1.1, T0.1
- **Kabul Kriterleri**:
  - [x] Her tablo kendi dosyasında; `schema/index.ts` tek export noktası
  - [x] Uygulama açılışında yerel migration'lar otomatik uygulanır *(Android/Expo Go 2026-12-01 doğrulandı; iOS bekliyor)*
  - [x] `useLiveQuery` ile canlı dinleme çalışır (örnek test)
- **Notlar**: Yerel şema sunucuyla aynı tablo ve sütun adlarını kullanır (`sync_seq` hariç; imleç `sync_state`'te). Yabancı anahtar ve check kısıtları yerelde yoktur: doğrulamayı domain zod şemaları yapar, pull sırasında çocuk kayıt ebeveynden önce gelirse yazma bozulmasın. Testlerde Node tarafı için `better-sqlite3` (devDependency) kullanılır. Migration üretmek için `npm run db:generate`.

### Görev T1.5: Repository katmanı
- **Açıklama**: Her varlık için ayrı repository. Yazma işlemi ve outbox kaydı tek transaction'dadır. Okumalar `watch*` metotlarıyla canlı sorgu olarak sunulur.
- **Dosyalar**: `src/data/repositories/{Business,Apiary,Hive,Queen,Inspection,Treatment,Feeding,Harvest,Relocation,Task,Outbox}Repository.ts` + her biri için `.test.ts`, `src/data/repositories/syncedRepository.ts` (ortak çekirdek: CRUD + outbox + `applyRemote` + `query`), `src/test-utils/repository-contract.ts` (her repository'nin geçtiği ortak test paketi), `src/data/db/client.ts` (`LocalDatabase` tipi), `src/data/db/liveQuery.test.tsx` (`watch*` + `useLiveQuery` örneği)
- **Bağımlılıklar**: T1.4
- **Kabul Kriterleri**:
  - [x] CRUD ve outbox işlemleri tek transaction içinde atomik (hata durumunda ikisi de geri alınır)
  - [x] Repository'ler yalnızca `data/db` ve domain tiplerini import eder
  - [x] Testler Node SQLite sürücüsüyle bellek içi veritabanında koşar
- **Notlar** (T1.6 için): Repository'ler `createXRepository(db, clock)` fabrikasıyla kurulur; `clock`, `src/lib/clock.ts`'deki `Clock` ile aynı biçimdedir. Yazmalar: `create` (kimliği çağıran üretir), `update`, `remove` (`deletedAt` doldurur); `updatedAt` her yazmada saatten alınır ve öncekinden en az 1 ms ileri gider. Aynı kaydın gönderilmemiş eski outbox girdisi yenisiyle değiştirilir (yalnızca son hali gider). Pull için `applyRemote(row)`: kuyruğa eklemez, yereldeki hal daha yeni ya da aynıysa `stale` döner, uygulanırsa o kaydın bekleyen girdisini siler. Outbox: `peek(limit)`, `markSent(ids)`, `markFailed(ids, hata)`, `count()`, `watchPending()`. Okumalar: `watch*` canlı sorgu (`useLiveQuery`), `list*`/`get*` anlık okuma; silinmiş kayıtlar görünmez. Saf veri katmanı olduğu için cihaz doğrulaması gerektirmez.

### Görev T1.6: Senkron motoru (istemci)
- **Açıklama**: Push, pull ve koordinasyon ayrı servislerdir. Backend ile iletişim tek bir API istemcisi üzerindendir. Senkron durumu reaktif bir store'da tutulur.
- **Dosyalar**: `src/data/supabase/client.ts`, `src/data/api/sync.client.ts`, `src/services/sync/{SyncPushService,SyncPullService,SyncCoordinator}.ts`, `src/services/sync/syncStore.ts`, her biri için `.test.ts`; ayrıca `src/services/sync/syncTriggers.ts` (ağ ve uygulama öne gelme olayları, `expo-network` + `AppState`), `src/services/sync/index.ts` (gerçek bağımlılıklarla kurulum: `getSyncCoordinator()`), `src/data/repositories/SyncStateRepository.ts` (`sync_state` imleci; servisler `data/db`'ye erişemediği için), `src/data/repositories/index.ts` (`createRepositories`/`getRepositories`), `src/test-utils/sync-fixtures.ts`, `package.json` (`@supabase/supabase-js`, `expo-network`); ek (2026-12-01, kayıttan sonra senkron): `src/data/repositories/{OutboxRepository,syncedRepository}.ts` (`onLocalChange` / `notifyLocalChange`), `src/services/sync/{SyncCoordinator,index}.ts`, `src/test-utils/repository-contract.ts`
- **Bağımlılıklar**: T1.2, T1.3, T1.5
- **Kabul Kriterleri**:
  - [x] Senkron iş mantığı UI bileşenlerinden tamamen soyutlanmış; hiçbir bileşen senkron servislerini doğrudan import etmez
  - [x] Kuyruk yönetimi, yeniden deneme (üstel bekleme) ve LWW çakışma çözümü testli
  - [x] Ağ geldiğinde/uygulama öne geldiğinde senkron otomatik tetiklenir (Android/Expo Go 2026-12-01: uçak modu kapanınca kendiliğinden senkronlandı; iOS bekliyor)
- **Notlar** (T1.7 ve T1.9 için): Motor `getSyncCoordinator()` (`src/services/sync/index.ts`) ile alınır. `start()` ilk senkronu yapar; ağ gelince, uygulama öne gelince ve yerel bir kayıt yazıldıktan 3 sn sonra (`LOCAL_CHANGE_DELAY_MS`; peş peşe kayıtlar tek gönderimde) yeniden senkronlar; `stop()` dinlemeyi ve bekleyen denemeyi bırakır; `sync()` elle tetikler (aynı anda tek senkron; sürerken gelen istek bitince bir kez daha çalışır). Oturum açılınca `start()`, kapanınca `stop()` çağrılmalı (T1.7); oturum yokken sunucu 401 döner ve durum `signedOut` olur. Durum `syncStore`'dadır (`getSnapshot`/`subscribe`, `useSyncExternalStore` ile uyumlu; T1.9 `useSyncStatus`): `status` (`idle`, `syncing`, `offline`, `error`, `signedOut`, `updateRequired`), `issue`, `lastSyncedAt`, `failureCount`, `nextRetryAt`, `rejectedCount`. Metin tutmaz; kullanıcıya gösterilecek metin i18n'den gelir. Bekleyen değişiklik sayısı için `OutboxRepository.watchPending()`. Push sonuçları: `applied`/`stale` kuyruktan çıkar; `missing_parent` ve `clock_skew` kuyrukta kalıp tekrar denenir; diğer redler kalıcıdır, kuyruktan çıkar ve Sentry'ye gider. Yeniden deneme: 2 sn, 4 sn, 8 sn… en fazla 5 dk; bağlantı yokken deneme yapılmaz, ağ gelince denenir. Sunucu 426 dönerse senkron durur (`updateRequired`).

### Görev T1.7: Kimlik doğrulama servisi ve ekranları
- **Açıklama**: E-posta + OTP ile giriş (2026-12-07'de telefon + SMS'ten çevrildi). Oturum yönetimi `AuthService`'te, ekranlar ve alt bileşenler ayrı dosyalarda.
- **Dosyalar**: `src/services/auth/AuthService.ts`, ~~`src/services/auth/sessionStorage.ts`~~ → `src/data/supabase/secureSessionStorage.ts` (Supabase istemcisi depoyu kurulurken ister ve `supabase-client` katmanı servisleri import edemez), `app/(auth)/login.tsx`, `app/(auth)/otp-verify.tsx`, `src/features/auth/screens/{LoginScreen,OtpVerifyScreen}.tsx`, `src/features/auth/components/{OtpCodeInput,ResendCodeButton}.tsx` (adres alanı için `components/ui/TextField`), `src/features/auth/hooks/{useLogin,useOtpVerify}.ts`; ayrıca `src/data/api/auth.client.ts` (servisler Supabase'e yalnızca `data/api` üzerinden erişir), `src/data/supabase/client.ts` (güvenli depo), `src/services/auth/{loginInput,index}.ts` (adres ve kod biçimi, `getAuthService()`), `src/features/auth/hooks/useSession.ts` ve `src/features/auth/screens/SessionGate.tsx` (oturum kapısı; `(auth)` ve `(tabs)` düzenleri bununla sarılır), `app/(auth)/_layout.tsx`, `app/(tabs)/_layout.tsx`, `src/test-utils/auth-mock.ts`, `package.json` (`expo-secure-store`), `jest.config.js` (`src/i18n` testleri). T0.8'den öne çekilenler: `src/theme/*` (GEÇİCİ değerler), `src/i18n/{index.ts,tr.json}`, `src/lib/format.ts`, `src/components/ui/Button/Button.tsx`. Ek (hesap değişiminde yerel veri): `src/data/repositories/LocalDataRepository.ts` ve `index.ts`'te `localData`
- **Bağımlılıklar**: T0.5, T0.8, T1.4
- **Kabul Kriterleri**:
  - [x] `login.tsx` ve `otp-verify.tsx` ayrı, ≤ 30 satırlık rota dosyalarıdır
  - [x] Kimlik mantığı UI'da değil `AuthService` içindedir; oturum güvenli depolamada tutulur (`expo-secure-store`, büyük değer parçalara bölünür)
  - [x] Oturum yoksa `(tabs)` grubuna erişim `(auth)`'a yönlendirilir (testli; Android/Expo Go 2026-12-01 doğrulandı, iOS bekliyor)
- **Notlar**: **E-postaya geçiş (2026-12-07, Eymen kararı):** SMS maliyeti nedeniyle giriş e-postaya gelen 6 haneli kodla yapılır (`signInWithOtp({ email })`, `verifyOtp({ type: 'email' })`); telefonla giriş ve Twilio kaldırıldı (`[auth.sms] enable_signup = false`). Yerelde e-postalar gönderilmez, http://127.0.0.1:54324 (Mailpit) kutusunda görünür; şablon `supabase/templates/login-code.html` (`confirmation` ve `magic_link`, kod `{{ .Token }}`). Sunucu tarafında yapılması gerekenler (Eymen): dev/prod panelinde Email sağlayıcısı açık ve yeni kayıt serbest; Authentication → Emails'te "Confirm signup" ve "Magic Link" şablonları Türkçe ve `{{ .Token }}` içerir; e-posta OTP uzunluğu 6; kendi SMTP sunucusu (ör. Resend) bağlanır, çünkü Supabase'in deneme sunucusu yalnızca proje ekibine ve saatte birkaç e-posta gönderir. Hata türleri (`AuthRequestError.kind`): `invalid_email`, `invalid_code`, `rate_limited`, `network`, `unavailable`, `unknown`; yalnızca `unavailable` ve `unknown` Sentry'ye gider. Yerel veri ve hesap değişimi (ek, 2026-12-04): çıkışta yerel veri silinmez; aynı hesap yeniden girerse kayıtları ve gönderilmemiş değişiklikleri yerinde durur. Telefondaki verinin hangi hesaba ait olduğu güvenli depoda (`auth.localDataOwner`) tutulur. **Başka bir hesapla** giriş yapılırsa (kodla girişte ya da açılışta depodaki oturumda), oturum açık sayılmadan önce önceki hesabın kayıtları, outbox'taki gönderilmemiş değişiklikleri ve senkron imleci tek transaction'da silinir (`LocalDataRepository.wipeAll()`); yeni hesabın verisi ilk senkronda baştan iner. Sahibi bilinmeyen veri (bu ekten önceki kurulumlar) silinmez, o anki hesaba yazılır. Silme başarısız olursa oturum açılmaz, oturum kapatılır ve hata Sentry'ye gider; bir sonraki girişte yeniden denenir. Önceki hesabın gönderilmemiş değişiklikleri kaybolur: çıkışta bekleyen değişiklik varsa uyarı göstermek T1.9/T6.5'te düşünülebilir. Referans içerik önbelleği (T4.1) herkese ortaktır, silinmez.

### Görev T1.8: Onboarding akışı ve ayrık adım ekranları
- **Açıklama**: İşletme adı, ilk arılık ve bildirim izni adımları ayrı rota dosyalarıdır. İlerleme `OnboardingService` ile saklanır.
- **Dosyalar**: `app/onboarding/{business-name,first-apiary,notifications}.tsx`, `src/features/onboarding/screens/{BusinessNameScreen,FirstApiaryScreen,NotificationPermissionScreen}.tsx`, `src/features/onboarding/components/OnboardingProgress.tsx`, `src/features/onboarding/hooks/useOnboardingStep.ts`, `src/features/onboarding/services/OnboardingService.ts`; ayrıca `src/features/onboarding/services/index.ts` (gerçek bağımlılıklarla `getOnboardingService()`), `src/features/onboarding/screens/OnboardingGate.tsx` (`(tabs)` düzenini sarar; ilk açılış bitmediyse kaldığı adıma gönderir), `src/features/onboarding/components/{StepRedirect,NameField,OnboardingStepLayout}.tsx` (adım yönlendirmesi, ad alanı, ortak adım düzeni), `app/onboarding/_layout.tsx` (oturum kapısı), `app/(tabs)/_layout.tsx`, `src/i18n/tr.json`, `src/test-utils/onboarding-mock.ts`, `package.json` (`expo-crypto` kimlik üretimi, `expo-notifications` izin)
- **Bağımlılıklar**: T1.6, T1.7
- **Kabul Kriterleri**:
  - [x] Her adım ayrı rota ve ayrı Screen dosyasıdır
  - [x] Akış yarım kalırsa uygulama kaldığı adımdan devam eder (testli; Android/Expo Go 2026-12-01 doğrulandı, iOS bekliyor)
- **Notlar**: İlerleme ayrıca saklanmaz, veriden çıkarılır: kullanıcının işletmesi yoksa 1. adım, arılığı yoksa 2. adım, bildirim adımı yanıtlanmadıysa 3. adım. Bildirim adımının yanıtlandığı cihazda (`expo-secure-store`, `onboarding.notificationsAnswered`) tutulur; izin verilse de verilmese de adım biter. Başka telefonda giriş yapan kullanıcının işletmesi ilk senkronda iner; bu yüzden ilk senkron bitene kadar (ya da çevrimdışı/hata durumuna düşene kadar) işletme adı sorulmaz. İlk girişte çevrimdışıysa ve hesap başka telefonda zaten varsa ikinci bir işletme açılabilir; sunucuda sahip başına tek işletme kuralı istenirse T1.3/T1.2'de ele alınmalı. İlk arılık yalnızca adla açılır; konum ve iklim bölgesi T2.1/T2.2'de. Sorumluluk reddi onayı (T4.8) bu akışa sonra eklenecek. `expo-notifications`'ın config plugin'i (bildirim simgesi vb.) T5.4'te eklenmeli.

### Görev T1.9: Ayarlar ana ekranı, senkron durum ekranı ve banner
- **Açıklama**: Ekranın üstünde duran `SyncBanner` ile detayları gösteren senkron durum ekranı ayrı ayrı kodlanır. Ayarlar sekmesinin iskeleti kurulur.
- **Dosyalar**: `app/(tabs)/settings.tsx`, `app/settings/sync-status.tsx`, `src/features/settings/screens/{SettingsScreen,SyncStatusScreen}.tsx`, `src/features/settings/components/{SyncBanner,SyncQueueList,SettingsMenuItem}.tsx`, `src/features/settings/hooks/useSyncStatus.ts`; ayrıca `src/services/sync/SyncStatusService.ts` ve `index.ts`'te `getSyncStatusService()` (hook repository'ye doğrudan erişemediği için bekleyen kayıtlar servisten okunur), `src/features/settings/screens/TabsHeader.tsx` (sekmelerin ortak başlığı; şerit başlığın üstünde durur, rota yalnızca `screens`'i import edebildiği için burada), `src/features/settings/components/SyncSummary.tsx` (son senkron zamanı; `lib/format`'ı yalnızca bileşenler kullanabilir), `src/features/settings/hooks/useAccount.ts` (numara ve çıkış), `app/settings/_layout.tsx` (oturum kapısı + geri düğmeli başlık), `app/(tabs)/_layout.tsx` (ayarlar sekmesi, başlık), `src/lib/format.ts` (`elapsedSince`), `src/theme/colors.ts` (uyarı/bilgi renkleri, GEÇİCİ), `src/i18n/tr.json`, `src/test-utils/sync-status-mock.ts`, `package.json` (`@expo/vector-icons`, sekme simgeleri)
- **Bağımlılıklar**: T1.6, T0.8
- **Kabul Kriterleri**:
  - [x] Senkron durumu `syncStore` → `useSyncStatus` → bileşen yoluyla reaktif aktarılır (bekleyen kayıtlar `SyncStatusService.watchPending()` → `useLiveQuery`)
  - [x] `SyncBanner` yalnızca props alır; store'a doğrudan bağlı değildir
- **Notlar**: Ayarlar sekmesi şimdilik "Senkron durumu" ve hesap bölümünden (numara, çıkış) oluşur; bildirimler, abonelik, hukuki metinler, hesap silme ve dışa aktarma kendi görevlerinde eklenir. Çıkış onay ister; gönderilmemiş kayıtlar telefonda kalır; aynı telefonda başka hesapla giriş yapılırsa silinir (bkz. T1.7 notu). Senkron şeridi her şey yolundayken görünmez. Yerel kayıt yazılınca senkron 3 sn sonra kendiliğinden başlar (T1.6 eki, 2026-12-01); yeniden deneme beklemesi sürerken, oturum yokken ve güncelleme gerekiyorken başlamaz.

---

## Faz 2: Arılık, Kovan, Kraliçe, Taşıma, QR

### Görev T2.1: Konum izni servisi ve rıza bileşeni
- **Açıklama**: İzin kontrolü ve koordinat alma `LocationService`'te; açık rıza ekranı ayrı bir bileşendir.
- **Dosyalar**: `src/services/location/LocationService.ts`, `src/features/apiary/components/LocationConsentModal.tsx`, `src/features/apiary/hooks/useLocationPermission.ts`; ayrıca `src/services/location/{index,manualCoordinates}.ts` (gerçek bağımlılıklar; elle girilen koordinatın doğrulanması), `src/features/apiary/components/ManualLocationInput.tsx` (elle konum alanları), `src/components/ui/TextField/TextField.tsx` (ortak yazı alanı; `NameField` artık bunu kullanır), `src/i18n/tr.json`, `app.config.ts` (+ test; `expo-location` config plugin'i: izin metni, arka plan konumu kapalı), `package.json` (`expo-location`)
- **Bağımlılıklar**: T1.8
- **Kabul Kriterleri**:
  - [x] İzin kontrolü ve koordinat alma UI'dan bağımsız, mock'lanabilir bir servistir
  - [x] Rıza reddedilirse manuel konum girişi mümkündür
- **Notlar** (T2.2 için): Akış: arılık formunda "Konumu ekle" → izin zaten varsa doğrudan `locate()`; yoksa önce `LocationConsentModal` (neden, ne zaman, nerede saklandığı) → "Konumumu kullan" `locate()`'i çağırır ve telefonun izin penceresi açılır; "Elle gireceğim" `ManualLocationInput`'u açar. İzin kalıcı kapatıldıysa (`canAskAgain: false`) panel ayarlara yönlendirir. `locate()` hata fırlatmaz: `permission_denied`, `services_disabled`, `timeout` (20 sn), `unavailable` döner; metinleri `location.failures.*`. Koordinat 5 ondalığa yuvarlanır (~1 m). Elle giriş `parseManualCoordinates({ latitude, longitude })` ile doğrulanır: virgül ya da nokta ondalık kabul edilir; ikisi de boşsa `null` (konum yok); hata türleri `required`/`invalid`/`out_of_range` (metinler `location.errors.*`). Kayıtta `locationSource` GPS için `gps`, elle için `manual`. Düzenleme ekranında `formatCoordinate` kayıtlı değeri virgüllü yazar. Yalnızca uygulama açıkken konum istenir; arka plan konumu kapalı.

### Görev T2.2: Arılık yönetimi
- **Açıklama**: Liste, ekleme, detay ve düzenleme ekranları ayrı rotalardır; iş mantığı `ApiaryService`'tedir.
- **Dosyalar**: `app/(tabs)/apiaries.tsx`, `app/apiaries/new.tsx`, `app/apiaries/[id]/index.tsx`, `app/apiaries/[id]/edit.tsx`, `src/features/apiary/screens/{ApiaryListScreen,ApiaryCreateScreen,ApiaryDetailScreen,ApiaryEditScreen}.tsx`, `src/features/apiary/components/{ApiaryForm,ApiaryCard,ClimateProfilePicker}.tsx`, `src/features/apiary/hooks/{useApiaries,useApiaryForm}.ts`, `src/features/apiary/services/ApiaryService.ts`; ayrıca `app/apiaries/_layout.tsx` (oturum kapısı, başlıklar, eklemenin modal açılması), `app/(tabs)/_layout.tsx` ve `src/features/settings/screens/TabsHeader.tsx` (Arılıklar sekmesi), `src/features/apiary/components/{ApiaryLocationField,ApiaryInfo}.tsx` (formun konum kısmı; detaydaki bilgi grubu), `src/features/apiary/hooks/useClimateProfiles.ts` (referans içerikten iklim profilleri), `src/features/apiary/services/index.ts` (`getApiaryService()`), `src/features/apiary/hooks/useLocationPermission.ts` (`locate()` artık sonucu nedeniyle döner), `src/data/repositories/ApiaryRepository.ts` (+ test; `watchById`), `src/services/location/manualCoordinates.ts` ve `src/lib/format.ts` (+ test; `formatDecimal`), `src/test-utils/apiary-mock.ts`, `src/i18n/tr.json`
- **Bağımlılıklar**: T2.1, T4.1
- **Kabul Kriterleri**:
  - [x] Her rota kendi dosyasındadır; ekleme ve düzenleme aynı `ApiaryForm` bileşenini kullanır
  - [x] Doğrulama domain şemasıyla servis katmanında yapılır
- **Notlar** (örnek özellik; Dönem B'de her özellik bu düzeni izler):
  - **Katmanlar:** rota yalnızca parametre okur → Screen hook'ları çağırıp bileşenlere props verir → hook `getApiaryService()` üstünden okur/yazar → servis repository'yi kullanır.
  - **Okuma:** `useApiaries`/`useApiary` servisin `watch*` sorgusunu `useLiveQuery` ile dinler; kayıt ya da senkron değişince ekran kendiliğinden yenilenir.
  - **Canlı sorgular `withServiceErrors` ile sarılmaz:** sarmalayıcı thenable sonucu Promise'e çevirir ve `useLiveQuery`'nin ihtiyaç duyduğu sorgu bilgisi kaybolur. Yalnızca yazan metotlar sarılır.
  - **Yazma:** form değerleri (metinler ve konum: `none`/`gps`/`manual`) servise gider. Servis elle konumu `parseManualCoordinates` ile çözer, kaydı `apiarySchema` ile doğrular ve `{ ok: false, errors }` ile alan bazlı hata türü döner. Ekran hata türünü `tr.json`'daki metne çevirir.
  - **Konum akışı (T2.1):** izin varsa doğrudan konum alınır. Yoksa önce açık rıza paneli açılır. İzin reddedilirse form elle girişe geçer.
  - **İklim bölgesi** referans içerikten (`climate_profiles`) gelir. İçerik T4.2'de gelene kadar seçici kapalıdır ve nedenini söyler; listede olmayan kayıtlı kod kaybolmaz.
  - **Kapsam dışı (sonraki işler):** arılık silme yok (kovanlarla birlikte ele alınmalı); kovan sayısı ve son ziyaret T2.3/T3.x'te kartlara eklenecek; "QR okut" T2.8'de.

### Görev T2.3: Kovan oluşturma (tekli ve toplu)
- **Açıklama**: Tekli ve toplu ekleme mantığı `HiveService`'te; iki ekran ayrı rotadır.
- **Dosyalar**: `app/hives/new.tsx`, `app/hives/bulk-new.tsx`, `src/features/hive/screens/{HiveCreateScreen,HiveBulkCreateScreen}.tsx`, `src/features/hive/components/{HiveForm,BulkHiveRangeInput}.tsx`, `src/features/hive/hooks/{useHiveForm,useBulkHiveCreate}.ts`, `src/features/hive/services/HiveService.ts`, `src/domain/hive/hive-numbering.ts`; ayrıca `app/hives/_layout.tsx` (oturum kapısı, başlıklar), `src/features/hive/services/index.ts` (`getHiveService()`), `src/features/hive/hooks/useHiveApiary.ts` (kovanın ekleneceği arılık; hook başka feature'ın hook'unu import edemez), `src/data/repositories/syncedRepository.ts` (`createMany`: tek transaction'da toplu ekleme) ve `HiveRepository.test.ts`, arılık detayında kovan sayısı ve ekleme düğmeleri için `src/features/apiary/{screens/ApiaryDetailScreen.tsx,hooks/useApiaries.ts,services/ApiaryService.ts,services/index.ts}`, `src/test-utils/hive-mock.ts`, `src/i18n/tr.json`
- **Bağımlılıklar**: T1.5, T2.2
- **Kabul Kriterleri**:
  - [x] Tekli ve toplu ekleme ekranları birbirinden bağımsız dosyalardır
  - [x] Toplu numaralandırma saf domain fonksiyonudur ve testlidir
  - [x] Toplu ekleme tek transaction'da yapılır (testli: biri eklenemezse hiçbiri eklenmez)
- **Notlar**: Kovanlar arılık detayından eklenir ("Kovan ekle", "Toplu ekle"); detayda kovan sayısı görünür, kovan listesi T2.4'te. Numara işletme içinde benzersizdir (başka arılıktaki kovanlar dahil; silinmiş kovanın numarası yeniden kullanılabilir). Form sıradaki numarayı önerir: işletmedeki en büyük numaradan bir fazlası (sınıra gelinmişse en küçük boş numara). Toplu ekleme "ilk numara – son numara" aralığıdır, sınırlar dahil, tek seferde en fazla 100 kovan; aralıktaki bir numara kullanılıyorsa hiçbiri eklenmez ve kullanılan numaralar gösterilir. Toplu eklenen kovanların adı ve notu boştur. Sunucuda numara için benzersizlik kısıtı yok: iki telefon çevrimdışıyken aynı numarayı verirse ikisi de kalır; gerekirse T2.4'te uyarı ya da T1.2'de kısıt düşünülmeli. Kovan düzenleme ve silme sonraki görevlerde (`HiveForm` düzenlemede de kullanılabilir).

### Görev T2.4: Kovan listesi, arama ve toplu işlemler
- **Açıklama**: Liste ekranı, filtre barı, kovan kartı ve toplu eylem çubuğu ayrı dosyalardır.
- **Dosyalar**: `app/hives/index.tsx`, `src/features/hive/screens/HiveListScreen.tsx`, `src/features/hive/components/{HiveFilterBar,HiveCard,BulkActionBar}.tsx`, `src/features/hive/hooks/{useHiveList,useHiveSelection}.ts`, `src/domain/hive/hive-filter.ts`; ayrıca `app/hives/_layout.tsx` (liste başlığı), `src/features/hive/services/{HiveService,index}.ts` (liste sorguları, toplu durum değişikliği), `src/data/repositories/syncedRepository.ts` (`updateMany`: tek transaction'da toplu güncelleme) ve `HiveRepository.test.ts`, `src/features/apiary/screens/ApiaryDetailScreen.tsx` ("Kovanları gör"), `src/test-utils/hive-mock.ts`, `src/i18n/tr.json`
- **Bağımlılıklar**: T2.3, T0.8
- **Kabul Kriterleri**:
  - [x] Filtreleme mantığı saf domain fonksiyonudur (`filterHives`, `matchesHiveQuery`, `countHivesByStatus`; testli)
  - [x] 200 kovanlık sanal liste performans kaybı olmadan render edilir (`HiveCard` memo'lu; FlatList, testte 200 kovandan yalnızca ilk sayfa çizilir; cihazda kaydırma akıcılığı denenmeli)
- **Notlar**: Liste arılık detayındaki "Kovanları gör" ile açılır (`/hives?apiaryId=`); `apiaryId` yoksa işletmenin tüm kovanları kartta arılık adıyla listelenir (ileride bir sekmeye bağlanabilir). Arama numara ya da ad ile yapılır: rakamlar numaranın başıyla eşleşir ("1" → 1, 12, 105), "No." ve "#" yok sayılır, ad Türkçe büyük/küçük harf duyarsız aranır. Varsayılan durum filtresi "Aktif"; çiplerde durum başına sayı var, boş durumlar gizlenir. Toplu işlem: kovanı basılı tutunca ya da "Seç" ile seçim açılır; şimdilik tek eylem "Durumu değiştir" (tek transaction'da). Filtre değişince görünmeyen kovanlar seçili sayılmaz. Kovana dokununca açılan kovan detayı henüz yok (T2.5/T3.x); taşıma (T2.6) ve etiket basma (T2.7) toplu işlem çubuğuna eklenecek.

### Görev T2.5: Kraliçe takibi
- **Açıklama**: Kraliçe rengi ve yaşı saf domain hesaplarıdır; geçmiş ekranı ve rozet ayrı dosyalardır.
- **Dosyalar**: `app/hives/[id]/queen.tsx`, `src/domain/queen/{queen-color,queen-age}.ts`, `src/features/queen/screens/QueenHistoryScreen.tsx`, `src/features/queen/components/{QueenBadge,QueenForm,QueenHistoryItem}.tsx`, `src/features/queen/hooks/useQueenHistory.ts`, `src/features/queen/services/QueenService.ts`; ayrıca `src/features/queen/components/QueenCurrentCard.tsx` (şu anki kraliçe kartı), `src/features/queen/hooks/useQueenForm.ts`, `src/features/queen/services/index.ts`, `src/domain/shared/timestamps.ts` (yerel "bugün" ve `GG.AA.YYYY` tarih girişi), `src/lib/format.ts` (`formatCalendarDate`), `app/hives/_layout.tsx` (ekran başlığı), `src/features/hive/components/HiveCard.tsx` ve `src/features/hive/screens/HiveListScreen.tsx` (kovana dokununca kraliçe ekranı), `src/test-utils/queen-mock.ts`, `src/i18n/tr.json`
- **Bağımlılıklar**: T2.3
- **Kabul Kriterleri**:
  - [x] Renk/yaş hesabı `Clock` enjekte edilerek testli (`queenColorForYear`, `queenMarkColor`, `queenAgeYears`, `parseBirthYear`; servis testlerinde saat ileri alınarak yaş ve "bu yılın rengi" değişir)
  - [x] Kraliçe kartı, formu ve rozeti ayrı bileşenlerdir (`QueenCurrentCard`, `QueenForm`, `QueenBadge`, `QueenHistoryItem`)
- **Notlar**: Renk uluslararası sıradadır (yılın son hanesi 1/6 beyaz, 2/7 sarı, 3/8 kırmızı, 4/9 yeşil, 5/0 mavi). Disk yalnızca işaretli ve yılı bilinen kraliçede renklidir; işaretsizde kesik çizgili boş disk (yıl yine yazılır), yıl bilinmiyorsa "?". Yaş doğum yılından sayılır (bu yıl doğan = "Bu yıl doğdu"). Yeni kraliçe eklenince önceki kraliçe yenisinin veriliş günüyle ve seçilen nedenle (değiştirildi/öldü/oğul verdi/bilinmiyor) kapatılır; "Kraliçe yok" ile kraliçe bugünle kapatılır ve kovan kraliçesiz kalır. Veriliş günü gelecekte ya da şu anki kraliçenin veriliş gününden önce olamaz. Kapatma ve ekleme iki ayrı yerel yazmadır: yarıda kalırsa kovan kraliçesiz görünür (iki kraliçeli değil). Kovan detayı (T3.6) gelene kadar listede kovana dokununca kraliçe ekranı açılır. Kayıt düzeltme/silme ve listede kraliçe diski sonraki görevlere bırakıldı.

### Görev T2.6: Kovan taşıma
- **Açıklama**: Tek ve toplu taşıma aynı ekran üzerinden; iş mantığı `HiveRelocationService`'tedir.
- **Dosyalar**: `app/hives/relocate.tsx`, `app/hives/_layout.tsx`, `src/features/hive/screens/{HiveRelocateScreen,HiveListScreen}.tsx`, `src/features/hive/components/{RelocationTargetPicker,RelocationSummary,BulkActionBar}.tsx`, `src/features/hive/hooks/useRelocation.ts`, `src/features/hive/services/{HiveRelocationService,index}.ts`, `src/data/repositories/{RelocationRepository,syncedRepository}.ts` (atomik taşıma), `src/i18n/tr.json`
- **Bağımlılıklar**: T2.3, T2.4
- **Kabul Kriterleri**:
  - [x] Tek ve toplu taşıma tek bir Screen üzerinden yürür; taşıma kaydı ve kovan güncellemesi atomiktir (testlerle; Android ve iOS'ta denenmedi)

### Görev T2.7: QR etiket PDF üretimi
- **Açıklama**: PDF çizim mantığı servistedir; önizleme ekranı ayrı rotadır.
- **Dosyalar**: `app/hives/qr-print.tsx`, `app/hives/_layout.tsx`, `src/features/hive/screens/{QrPrintScreen,HiveListScreen}.tsx`, `src/features/hive/components/{QrLabelPreview,LabelLayoutPicker,BulkActionBar}.tsx`, `src/features/hive/hooks/useQrPrint.ts`, `src/features/hive/services/{PdfExportService,index}.ts`, `src/domain/hive/{qr-payload,qr-label-layout}.ts`, `src/i18n/tr.json`, `package.json` (`expo-print`, `expo-sharing`, `qrcode`)
- **Bağımlılıklar**: T2.3
- **Kabul Kriterleri**:
  - [x] PDF üretimi UI render işleminden ayrı servis dosyasındadır (`PdfExportService`; Android ve iOS'ta denenmedi)
  - [x] QR içeriği (deep link) saf domain fonksiyonuyla üretilir ve testlidir (`qr-payload.ts`)

### Görev T2.8: QR tarayıcı ve yönlendirme
- **Açıklama**: Kamera ekranı ve QR → rota çözümleyicisi ayrı dosyalardır.
- **Dosyalar**: `app/scanner.tsx`, `src/features/scanner/screens/ScannerScreen.tsx`, `src/features/scanner/components/{CameraView,ScanOverlay}.tsx`, `src/features/scanner/hooks/useQrScan.ts`, `src/services/navigation/{DeepLinkRoutingService,index}.ts`; ayrıca `src/features/home/screens/HomeScreen.tsx` ve `src/features/apiary/screens/ApiaryListScreen.tsx`, `src/features/hive/screens/HiveListScreen.tsx` ("QR okut" düğmesi), `src/i18n/tr.json`, `app.config.ts` ve `package.json` (`expo-camera`)
- **Bağımlılıklar**: T2.7, T1.4
- **Kabul Kriterleri**:
  - [x] Kamera görünümü ve rota çözümleyici servis ayrı dosyalardır; çözümleyici testli
  - [x] Bilinmeyen/başka işletmeye ait QR için anlaşılır hata gösterilir (Android ve iOS'ta denenmedi)

---

## Faz 3: Saha Denetimi ve Modüler Form Ekranları

### Görev T3.1: Hızlı denetim formu
- **Açıklama**: Denetim ekranı tek parça yazılmaz; her form grubu ayrı bileşendir. Form durumu merkezi hook'ta, kayıt `InspectionService`'tedir.
- **Dosyalar**: `app/inspections/[hiveId]/new.tsx`, `app/inspections/_layout.tsx`, `src/features/inspection/screens/InspectionCreateScreen.tsx`, `src/features/inspection/components/{FrameCounterSection,QueenStatusSection,VarroaCalculatorSection,NotesSection}.tsx`, `src/features/inspection/hooks/{useInspectionForm,useNoteDictation}.ts`, `src/features/inspection/services/{InspectionService,index}.ts`, `src/domain/inspection/varroa-rate.ts`, `src/i18n/tr.json`
- **Bağımlılıklar**: T2.5, T0.8
- **Kabul Kriterleri**:
  - [x] Her form grubu izole bileşendir ve yalnızca props alır
  - [x] Form durumu ve validasyonu `useInspectionForm` üzerinden yönetilir
  - [x] Varroa oranı hesabı saf domain fonksiyonudur
  (Testlerle; Android ve iOS'ta denenmedi.)

### Görev T3.2: Toplu denetim oturumu
- **Açıklama**: Saha sihirbazı ve oturum özeti ayrı rotalardır. Oturum durumu servis/store katmanındadır.
- **Dosyalar**: `app/inspections/session.tsx`, `app/inspections/summary.tsx`, `src/features/inspection/screens/{InspectionSessionScreen,InspectionSummaryScreen}.tsx`, `src/features/inspection/components/{SessionProgressBar,SessionHiveNavigator,SessionSummaryList}.tsx`, `src/features/inspection/hooks/useInspectionSession.ts`, `src/features/inspection/services/InspectionSessionService.ts`, `src/features/inspection/services/inspectionSessionStore.ts`
- **Bağımlılıklar**: T3.1, T2.8, T2.4
- **Kabul Kriterleri**:
  - [x] Oturum mantığı bileşen state'inde değil servis/store katmanındadır
  - [x] Uygulama kapanıp açılsa da oturum kaldığı kovandan devam eder (testte; cihazda denenmedi)

### Görev T3.3: İlaçlama kaydı ve arınma süresi
- **Açıklama**: Arınma süresi hesabı saf domain fonksiyonu, kayıt `TreatmentService`, ürün seçimi ayrı bileşendir.
- **Dosyalar**: `app/treatments/{new,_layout}.tsx`, `src/features/treatment/screens/TreatmentCreateScreen.tsx`, `src/features/treatment/components/{TreatmentProductPicker,TreatmentForm}.tsx`, `src/features/treatment/hooks/{useTreatmentForm,useNoteDictation}.ts`, `src/features/treatment/services/{TreatmentService,index}.ts`, `src/domain/treatment/withdrawal-period.ts`, `src/i18n/tr.json`; sonradan bitiş tarihi (2026-12-25): `app/treatments/[id]/end.tsx`, `src/features/treatment/screens/TreatmentEndScreen.tsx`, `src/features/treatment/components/{TreatmentEndForm,TreatmentWithdrawalPreview}.tsx`, `src/features/treatment/hooks/useTreatmentEnd.ts`, `src/features/hive/components/{HiveTimelineList,timeline/TimelineEntry,timeline/TreatmentTimelineItem}.tsx`, `src/features/hive/screens/HiveDetailScreen.tsx`, `src/features/harvest/{services/HarvestService.ts,components/WithdrawalConflictAlert.tsx,screens/HarvestCreateScreen.tsx}` (+ testleri)
- **Bağımlılıklar**: T2.4, T4.1
- **Kabul Kriterleri**:
  - [x] Hesaplama domain'de, kayıt serviste, form elemanları ayrı bileşenlerdedir (testlerle; cihazda denenmedi)
- **Notlar**: Sonradan bitiş tarihi (2026-12-25, Eymen/Claude; Faruk'un bulduğu eksik): bitiş günü boş kaydedilen (süren) ilaçlamanın kovan detayındaki zaman çizelgesi satırında "Bitiş tarihini gir" düğmesi `/treatments/[id]/end` ekranını açar. Ekran ilacı ve başlangıcı gösterir; bitiş günü bugünle başlar, arınma önizlemesi bu günden hesaplanır. Kayıt `TreatmentService.end` ile senkron `update`'ten outbox'a gider; gelecek ya da başlangıçtan önceki gün reddedilir, bitmiş ya da silinmiş kayda yazılmaz. Bal sağımındaki arınma uyarısında da süren ilaçlamanın satırında aynı düğme var. Kovan listesinin seçim çubuğunda toplu "İlaçla" da var (T3.4 notu). Android ve iOS'ta denenmedi.

### Görev T3.4: Besleme kaydı
- **Açıklama**: Ekran, besin tipi seçici ve servis ayrı dosyalardır.
- **Dosyalar**: `app/feedings/{new,_layout}.tsx`, `src/features/feeding/screens/FeedingCreateScreen.tsx`, `src/features/feeding/components/{FeedingTypeSelector,FeedingForm}.tsx`, `src/features/feeding/hooks/{useFeedingForm,useNoteDictation}.ts`, `src/features/feeding/services/{FeedingService,index}.ts`, `src/domain/feeding/feeding-amount.ts`, `src/i18n/tr.json`; toplu giriş (2026-12-25): `src/features/hive/components/BulkActionBar.tsx`, `src/features/hive/screens/HiveListScreen.tsx` (+ testleri)
- **Bağımlılıklar**: T2.4
- **Kabul Kriterleri**:
  - [x] Ekran, servis ve seçim bileşeni ayrı dosyalardır; çoklu kovana tek seferde kayıt yapılabilir (testlerle; cihazda denenmedi)
- **Notlar**: Toplu giriş (2026-12-25, Eymen/Claude; Faruk'un bulduğu eksik): kovan listesinin seçim çubuğunda yan yana "Besle" ve "İlaçla" var; seçilen kovanlarla `feedings/new?ids=…` ve `treatments/new?ids=…` açılır, seçim kapanır. Önceden bu formlara yalnızca tek kovanın sayfasından girilebiliyordu. Android ve iOS'ta denenmedi.

### Görev T3.5: Bal sağımı ve arınma çakışma uyarısı
- **Açıklama**: Çakışma kontrolü saf domain fonksiyonudur; uyarı ayrı bileşendir.
- **Dosyalar**: `app/harvests/{new,_layout}.tsx`, `src/features/harvest/screens/HarvestCreateScreen.tsx`, `src/features/harvest/components/{HarvestForm,WithdrawalConflictAlert}.tsx`, `src/features/harvest/hooks/{useHarvestForm,useNoteDictation}.ts`, `src/features/harvest/services/{HarvestService,index}.ts`, `src/domain/harvest/withdrawal-conflict.ts`, `src/i18n/tr.json`
- **Bağımlılıklar**: T3.3
- **Kabul Kriterleri**:
  - [x] Çakışma kontrolü saf ve testli; uyarı diyaloğu ayrı bileşendir (cihazda denenmedi)

### Görev T3.6: Kovan detayı ve zaman çizelgesi
- **Açıklama**: Detay ekranı; özet kartı, zaman çizelgesi listesi ve olay tipi başına öğe bileşenlerinden oluşur.
- **Dosyalar**: `app/hives/[id]/index.tsx`, `src/features/hive/screens/HiveDetailScreen.tsx`, `src/features/hive/components/{HiveOverviewCard,HiveTimelineList,HiveQuickActions}.tsx`, `src/features/hive/components/timeline/{InspectionTimelineItem,TreatmentTimelineItem,FeedingTimelineItem,HarvestTimelineItem,RelocationTimelineItem,QueenTimelineItem}.tsx`, `src/features/hive/hooks/useHiveTimeline.ts`, `src/features/hive/services/HiveTimelineService.ts`
- **Bağımlılıklar**: T3.1, T3.3, T3.4, T3.5, T2.6
- **Kabul Kriterleri**:
  - [x] Zaman çizelgesi öğeleri olay tipine göre ayrı bileşenlerde render edilir
  - [x] Olayların birleştirilmesi/sıralanması serviste yapılır (testlerle; cihazda denenmedi)

### Görev T3.7: Arılık operasyonel özet paneli
- **Açıklama**: Panel bağımsız widget'ların birleşimidir; her widget'ın kendi hook'u vardır.
- **Dosyalar**: `app/apiaries/[id]/dashboard.tsx`, `src/features/apiary/screens/ApiaryDashboardScreen.tsx`, `src/features/apiary/components/{StatCardGrid,AlertSection,WeatherCardSlot}.tsx`, `src/features/apiary/hooks/{useApiaryStats,useApiaryAlerts}.ts`, `src/features/apiary/services/ApiaryStatsService.ts`
- **Bağımlılıklar**: T3.6
- **Kabul Kriterleri**:
  - [x] Paneldeki her kart bağımsız bileşen ve hook'a sahiptir (testlerle; cihazda denenmedi)
  - [x] Hava kartı yeri (`WeatherCardSlot`) T5.2'deki `WeatherWidget` ile doldurulacak şekilde hazırdır

---

## Faz 4: Referans İçerik ve Takvim Motoru

### Görev T4.1: Referans içerik servisi (backend + istemci)
- **Açıklama**: Referans tablolar sürümlü olarak `reference-content` Edge Function'ından sunulur; istemci sürüm kontrolüyle yerel önbelleğe alır.
- **Dosyalar**: `supabase/migrations/<zaman>_create_reference_tables.sql`, `supabase/functions/reference-content/index.ts`, `reference-content/routes/{manifest,content}.route.ts`, `reference-content/services/{reference-manifest,reference-content}.service.ts`, `reference-content/repositories/reference.repository.ts`, `reference-content/tests/*.test.ts`, `src/data/api/reference-content.client.ts`, `src/data/db/schema/reference.ts`, `src/services/reference/ReferenceContentService.ts`; ayrıca `supabase/tests/database/reference_test.sql` (pgTAP) ve `sync_test.sql` (public tablo listesine referans tabloları), `supabase/config.toml` (`[functions.reference-content]`), `drizzle/0001_reference_cache.sql` + `meta/*` + `migrations.js` (üretilen), `src/data/db/schema/index.ts` ve `schema.test.ts`, `src/data/repositories/{ReferenceCacheRepository,index}.ts` (servis yerel veritabanına repository üzerinden erişir), `src/services/reference/index.ts` (`getReferenceContentService()`), `src/services/sync/{SyncCoordinator,index}.ts` (`afterSync`: başarılı senkrondan sonra sürüm kontrolü)
- **Bağımlılıklar**: T1.3, T1.6
- **Kabul Kriterleri**:
  - [x] Manifest ve içerik uç noktaları ayrı route dosyalarıdır
  - [x] İstemci yalnızca sürümü değişen tabloları indirir; çevrimdışı önbellekten çalışır
- **Notlar** (T4.2 ve sonrası için): Sunucuda tek esnek tablo: `reference_tables(name, version, updated_at)` manifesttir; `reference_items(table_name, code, sort_order, data jsonb)` içeriktir. `data`'nın alanlarını T4.2'deki domain şemaları (`src/domain/reference/*`) belirler ve doğrular; yeni bir referans tablosu eklemek migration gerektirmez, seed'de `reference_tables`'a satır eklemek yeter. Sürüm, `reference_items`'taki her ekleme/güncelleme/silme deyiminde tablo başına 1 artar (yüz satırlık seed bir kez). Yazma yalnızca migration/seed ya da service_role ile; kullanıcı yalnızca okur (RLS). İstemci: `getReferenceContentService()` → `refresh()` (her başarılı senkrondan sonra kendiliğinden), `getItems(tablo)` anlık, `watch(tablo)` + `toItems(rows)` canlı (`useLiveQuery`); öğe biçimi `{ code, sortOrder, data }`. Çevrimdışıyken önbellekten okunur; sunucudan kalkan tablo önbellekten silinir.

### Görev T4.2: İlk içerik derlemesi
- **Açıklama**: İklim profilleri, nektar akışları ve ilaç verileri alan başına ayrı seed dosyalarındadır.
- **Dosyalar**: `supabase/seed/reference/{climate_profiles,nectar_flows,treatment_products}.sql`, `src/domain/reference/{climate-profile,nectar-flow,treatment-product,reference-fields}.ts`, `scripts/generate-reference-seeds.mjs` (seed'leri `docs/icerik/*.csv`'den üretir; `--check` farkı bildirir), `supabase/tests/database/reference_test.sql` (manifest sorgusu testin kendi tablolarına daraltıldı), `src/features/treatment/services/TreatmentService.ts` (arınma süresi yalnızca doğrulanmış üründe forma kopyalanır)
- **Bağımlılıklar**: T4.1
- **Kabul Kriterleri**:
  - [x] Seed verileri domain şemalarıyla doğrulanır (test)
  - [x] Her seed dosyası tek bir alanı kapsar
- **Notlar**: İçerik şimdilik yalnızca yerel `db reset`/`db start` ile yüklenir; dev ve prod'a nasıl gideceği (migration ya da CI adımı) **uzman onayından sonra** kararlaştırılır: iklim profillerinin hepsi ve 6 nektar akışı `uzman_onayi_gerekli` durumunda. Uygulama arınma süresini yalnızca `reviewStatus: 'verified'` üründe forma kopyalar.

### Görev T4.3: İçerik geri bildirimi
- **Açıklama**: "Bu öneri bölgemde farklı" aksiyonu; bileşenler ayrı, kayıt `content-feedback` Edge Function'ı üzerinden.
- **Dosyalar**: `supabase/functions/content-feedback/index.ts`, `content-feedback/routes/feedback.route.ts`, `content-feedback/services/content-feedback.service.ts`, `content-feedback/repositories/feedback.repository.ts`, `content-feedback/tests/*.test.ts`, `supabase/migrations/20261225002000_create_content_feedback.sql`, `supabase/tests/database/content_feedback_test.sql` (+ `sync_test.sql` tablo listesi), `supabase/config.toml` (`[functions.content-feedback]`), `src/domain/reference/content-feedback.ts` (+ test), `src/data/db/schema/content_feedback_queue.ts` (+ `drizzle/0003_content_feedback_queue.sql`), `src/data/repositories/ContentFeedbackQueueRepository.ts` (+ test, `index.ts`, `LocalDataRepository.ts`), `src/data/api/content-feedback.client.ts` (+ test), `src/services/reference/ContentFeedbackService.ts` (+ test, `index.ts`), `src/services/sync/index.ts` (`afterSync`), `src/components/ui/FeedbackButton/FeedbackButton.tsx`, `src/features/calendar/components/FeedbackModal.tsx`; arayüz (2026-12-25): `src/components/ui/FeedbackButton/FeedbackButton.tsx`, `src/features/calendar/components/{FeedbackModal,FeedbackForm,FeedbackConfirmation}.tsx`, `src/features/calendar/hooks/useContentFeedback.ts` (+ testleri)
- **Bağımlılıklar**: T4.2, K5 (K5 yalnızca gerçek geri bildirimin toplanması içindir; kodu engellemez)
- **Kabul Kriterleri**:
  - [x] Geri bildirim formu bağımsız bileşendir ve içerik kimliğini servise iletir (`FeedbackButton`, `FeedbackModal`, `useContentFeedback`; 2026-12-25; T4.7'de görev detayındaki kural önerilerine bağlandı; cihazda denenmedi)
  - [x] Çevrimdışıyken gönderim kuyruğa alınır (servis ve testleri; cihazda bakılmadı)
- **Notlar**: 2026-12-25'te ekransız kısım yapıldı: tablo, RLS, pgTAP, Edge Function, istemci ve kuyruklu servis. Form `getContentFeedbackService().submit({ content, reason, comment?, climateProfileCode?, suggestedOn? })` çağırır; `content` `{ type: 'rule', ruleId }` ya da `{ type: 'reference_item', table, code }`, `reason` `too_early | too_late | not_applicable | other`, not en fazla 500 karakter. Sonuç `sent` ya da `queued`; ikisinde de form kapanabilir. Geri bildirim önce telefondaki `content_feedback_queue`'ya yazılır, sonra gönderilir; gönderilemezse her başarılı senkrondan sonra yeniden denenir. Kimlik telefonda üretildiği için tekrar gönderim sunucuda ikinci kayıt açmaz. 400/422 ya da 10 kez sunucu hatası alan kayıt düşürülür ve Sentry'ye bildirilir. Başka hesapla girişte kuyruk da silinir. Sunucuda kullanıcı yalnızca kendi kaydını ekler ve okur; değiştiremez, silemez; `received_at`'i yazamaz. Kullanıcı silinince kayıtları da silinir (`on delete cascade`, T6.5). Konum gönderilmez, bölge bilgisi yalnızca iklim profili kodudur. Düğme ve form (2026-12-25, Eymen/Claude): `FeedbackButton` (`components/ui`, varsayılan metin `ui.feedbackButton.label`), `FeedbackModal` (`BottomSheet` üstünde; alt parçalar `FeedbackForm`, `FeedbackConfirmation`) ve `useContentFeedback`; hook içerik kimliğini, nedeni, notu ve bağlamı (iklim profili, öneri günü) `ContentFeedbackService.submit`'e iletir, sonuç `sent`/`queued` olunca kısa bir teşekkür gösterilir (queued: "İnternet gelince gönderilecek"). T4.7'de görev detayına (`TaskDetailScreen`) bağlandı: yalnızca kural görevinde görünür, içerik kimliği görevin `ruleId`'si, bağlam arılığın iklim profili ve görevin ilk günüdür (`dueOn`); ekran paneli her açtığında `reset()` çağırır. Android ve iOS'ta denenmedi (özellikle klavye açıkken notun ve Gönder düğmesinin görünmesi).

### Görev T4.4: Modüler kural motoru
- **Açıklama**: Kural motoru çekirdeği ve her kural ayrı dosyadır; motor kayıtlı kuralları çalıştırır.
- **Dosyalar**: `src/domain/calendar/{RuleEngine,Rule,RuleContext,Recommendation}.ts`, `src/domain/calendar/rules/index.ts` (kural kaydı), `src/domain/calendar/RuleEngine.test.ts`
- **Bağımlılıklar**: T1.1, T4.1
- **Kabul Kriterleri**:
  - [x] Kural eklemek/çıkarmak yalnızca `rules/index.ts` kaydını değiştirir (Open/Closed)
  - [x] Motor saf ve `Clock` enjekteli; testleri mevcut
- **Notlar** (T4.5–T4.6 için): Kural `RecommendationDraft` döndürür; `ruleId`, `kind`, `apiaryId` ve `dedupKey` (`<ruleId>:hive|apiary:<id>:<period>`) motorca eklenir. `period` aynı olay için günden güne değişmemelidir (`2027`, `2027-03`, `2027-W12` ya da kayıt id'si). Hatalı kural ya da geçersiz taslak diğerlerini durdurmaz, `failures`'a yazılır. Kural id'leri kalıcıdır, değiştirilmez ve yeniden kullanılmaz. `RuleContext`'teki referans tipleri şimdilik yalnızca `{ code }`; T4.5 bunları `src/domain/reference/*` tipleriyle değiştirir. Task varlığında tür, öncelik, pencere sonu ve i18n anahtarı alanı yok; T4.6 bunun için migration ya da başka bir yol seçer.

### Görev T4.5: MVP kural seti
- **Açıklama**: 13 MVP kuralı, her biri ayrı dosyada ve ayrı testle.
- **Dosyalar**: `src/domain/calendar/rules/<Ad>Rule.ts` + `<Ad>Rule.test.ts` (13 adet; ör. `SpringCheckRule`, `VarroaTreatmentRule`), `src/domain/calendar/rules/index.ts` (kayıt), `src/domain/calendar/RuleContext.ts` (referans tipleri `src/domain/reference/*`'e bağlanır), `src/domain/calendar/season.ts` (+ test; profilden mevsim ayları, ülke geneli varsayılanlar, pencere ve tarih yardımcıları), `src/test-utils/rule-fixtures.ts` (kural testlerinin kurucuları), `src/i18n/tr.json` (`calendar.rules.*` başlık ve gerekçe metinleri)
- **Bağımlılıklar**: T4.4, T4.2
- **Kabul Kriterleri**:
  - [x] Her kural kendi dosyasında, parametrik (iklim profili/referans veriden) çalışır
  - [x] Her kuralın sınır durumlarını kapsayan bağımsız testi var
- **Notlar**: 13 kural (kimlik → ne önerir):
  - Mevsim, arılık geneli: `spring-check` (ilk ilkbahar kontrolü), `spring-feeding-check` (kritik ilkbaharda kek stoğu), `nectar-flow-prep` (önemli akımdan önceki ay: ballık, ilaçlamayı bitir; uzman onaysız akım düşük öncelikli), `autumn-feeding` (sonbahar beslemesi; ana akımda önerilmez), `wintering-prep` (kışa hazırlık).
  - Kovan sağlığı, kovan başına: `inspection-due` (aktif mevsimde 14 günde bir denetim, 21 günde yüksek öncelik), `varroa-high` (son ölçüm yüksekse mücadele; ana akımdaysa akım bitince), `queenless-follow-up` (kraliçesiz: hemen; görülmedi: 7 gün sonra), `queen-replacement` (2 yaş ve üstü kraliçe).
  - İlaç, hasat, oğul: `treatment-removal` (açık ilaçlamada şeridi çıkarma; süre doğrulanmış etiketten, yoksa 42 gün), `autumn-varroa-treatment` (ana akımdan sonra, arılık geneli), `honey-harvest` (akım sonu; arınma süresi bitmeden önerilmez), `swarm-prevention` (akımdan önceki 6 hafta, güçlü koloni).
  - Aylar `season.ts`'teki `seasonCalendar`'dan gelir: profil yoksa ya da ay boşsa ülke geneli (kritik ilkbahar Ocak–Mart, sonbahar bakımı Eylül) ya da türetilmiş değer; ana akım bilinmiyorsa akıma bağlı kurallar öneri üretmez. Öneri, günü gelmeden 14 gün önce görünür. Hiçbir kural ilaç adı ya da doz önermez; etiketteki talimata yönlendirir.
  - `rules/index.test.ts` bir yıl boyunca bütün kuralları çalıştırır: hata yok, her metin `tr.json`'da ve değişkenleri öneride, her metin en az bir kez üretiliyor.
  - Açık noktalar (T4.6/T4.7): mevsim başında `inspection-due` her kovan için `spring-check` ile aynı gün açılabilir; arınma süresi 0 olan açık ilaçlama hasadı ertelemez (`treatment-removal` şeridi hatırlatır). Metinler uzman ve Faruk tarafından gözden geçirilmeli.

### Görev T4.6: Görev materyalizasyon servisi
- **Açıklama**: Kural önerilerini yerel görevlerle uzlaştırır (oluştur, güncelle, tekilleştir).
- **Dosyalar**: `src/services/calendar/{TaskMaterializerService,TaskMaterializerService.test,index}.ts`, `src/domain/calendar/task-dedup.ts` (+ test), görev tablosuna öneri alanları: `src/domain/entities/task.ts` (+ test), `supabase/migrations/20261224001000_add_task_recommendation_fields.sql`, `supabase/tests/database/task_recommendation_test.sql`, `src/data/db/schema/tasks.ts` (+ `schema.test.ts`), `drizzle/0002_task_recommendation.sql` (+ `drizzle/meta`, `migrations.js`; `npm run db:generate` ile), `src/data/repositories/TaskRepository.test.ts`
- **Bağımlılıklar**: T4.5, T1.5, T2.6, T3.1
- **Kabul Kriterleri**:
  - [x] Tekilleştirme saf domain fonksiyonu; servis UI'dan bağımsız
  - [x] Kullanıcının tamamladığı/ertelediği görevler yeniden üretilmez
- **Notlar**: `getTaskMaterializerService().materializeBusiness(businessId)` her arılık için kural motorunu çalıştırır ve önerileri görevlerle uzlaştırır (`planRuleTasks`): yeni öneri → görev; bekleyen görev güncel öneriye getirilir; önerisi kalmayan bekleyen görev kaldırılır (soft delete); tamamlanan, ertelenen ya da kapatılan görev hiç değişmez ve anahtarı yeniden görev üretmez; aynı anahtarlı kopyalar tekilleştirilir. Aynı veriyle ikinci çalıştırma hiçbir şey yazmaz. Görev tablosuna `kind`, `priority`, `window_ends_on` ve `message` (jsonb: başlık ve gerekçenin çeviri anahtarı + değişkenleri) eklendi; elle eklenen görevde boştur. Servis çeviri dosyasını kullanamadığı için `title`'a başlığın anahtarı yazılır; ekran `message`'ı `t()` ile çevirir. Alanlar kural görevinde zorunlu değildir: eski uygulama sürümü bir kural görevini güncellerse boş gelebilir. Servisin ne zaman çalışacağı T4.7'de bağlanır (takvim/Bugün ekranı açılınca, senkron sonrası). **Sunucu migration'ı yalnızca dosya olarak eklendi, dev ve prod'a uygulanmadı**; `main`'e girince CI dev'e yükler.

### Görev T4.7: Takvim ekranları
- **Açıklama**: Takvim sekmesi; günlük, haftalık, aylık ve yıllık görünümler ayrı bileşenlerdir. Görev detayı ayrı rotadır. Ana sayfa bugünün görevlerini gösterir.
- **Dosyalar**: `app/(tabs)/{_layout,calendar}.tsx`, `app/tasks/{_layout,[id]}.tsx`, `src/domain/calendar/{calendar-grid,agenda}.ts`, `src/domain/notifications/reminder-plan.ts` (`priorityRank`), `src/services/calendar/{CalendarService,index}.ts`, `src/features/calendar/screens/{CalendarScreen,TaskDetailScreen}.tsx`, `src/features/calendar/components/{CalendarDayView,CalendarWeekView,CalendarMonthView,CalendarYearView,CalendarViewSwitcher,CalendarPeriodNav,TaskGroup,TaskDetailCard,TaskActions,SnoozeSheet}.tsx`, `src/features/calendar/components/calendarTexts.ts`, `src/features/calendar/hooks/{useCalendarTasks,useTaskDetail}.ts`, `src/components/ui/TaskListItem/{TaskListItem.tsx,taskText.ts}`, `src/features/home/{screens/HomeScreen,components/TodayTasksCard}.tsx`, `src/features/home/hooks/useTodayTasks.ts`, `src/features/settings/{screens/TabsHeader,components/GlassTabBar}.tsx`
- **Bağımlılıklar**: T4.6, T0.8
- **Kabul Kriterleri**:
  - [x] Her takvim görünümü ayrı bileşen dosyasıdır (testlerde; cihazda denenmedi)
  - [x] Görev detayı bağımsız rota dosyasıdır; görev tamamla/ertele işlemleri serviste (testlerde; cihazda denenmedi)
- **Notlar (2026-12-25, Faruk/Claude)**: Ana Sayfa ile takvim aynı servisi kullandığı ve feature'lar birbirini import edemediği için `CalendarService` `src/services/calendar`'da, görev satırı `src/components/ui/TaskListItem`'da. Gün: açık görev hatırlatma gününde (`reminderDateOf`), tamamlanan görev yapıldığı günde görünür; kapatılan görev takvimde yoktur. Sayılar yalnızca açık görevleri sayar; günü geçen açık görevler hangi dönem açık olursa olsun üstte durur. Görev üretimi (`materializeBusiness`) takvim ya da Ana Sayfa odaklanınca, uygulama öne gelince ve başarılı senkrondan sonra `startRefreshing` ile çalışır. Erteleme 1, 3 ya da 7 gündür; görevin gösterildiği günden, günü geçmişse bugünden sayılır. Tamamlama ve kapatma görev detayında "Geri al" ile geri alınır (görev ilk gününe döner). Sekme hafta görünümüyle açılır. Kalabalık günlerde ilk görevler gösterilir (hafta 4, gün 20, geciken 3), gerisi "Hepsini göster" ile. Ay ızgarasında hücre yüksekliği en az 56'dır, genişliği 7 sütun yüzünden telefonda 56'nın altındadır (yaklaşık 45–50). Dört sekmede ad sığmazsa küçülür. **Kapsam dışı kaldı**: elle görev ekleme, bildirime dokununca görevi açma. Android ve iOS'ta denenmedi.

### Görev T4.8: Sorumluluk reddi
- **Açıklama**: Metin sayfası ve onboarding onay modalı ayrı; onay kontrolü `LegalComplianceService`'te.
- **Dosyalar**: `app/legal/disclaimer.tsx`, `src/features/legal/screens/DisclaimerScreen.tsx`, `src/features/legal/components/DisclaimerApprovalModal.tsx`, `src/services/legal/LegalComplianceService.ts`
- **Bağımlılıklar**: T1.8, T4.7
- **Kabul Kriterleri**:
  - [ ] Onay sürümü ve zamanı `LegalComplianceService` ile kaydedilir; metin sürümü değişince yeniden sorulur

---

## Faz 5: Hava Durumu Servisleri ve Bildirimler

### Görev T5.1: `weather-forecast` Edge Function'ı
- **Açıklama**: Route HTTP'yi karşılar, servis önbelleği ve iş mantığını yönetir, provider sağlayıcıya bağlanır. Sağlayıcılar ortak bir arayüzü uygular.
- **Dosyalar**: `supabase/migrations/<zaman>_create_weather_cache.sql`, `supabase/functions/weather-forecast/index.ts`, `weather-forecast/routes/forecast.route.ts`, `weather-forecast/services/{forecast,forecast-cache}.service.ts`, `weather-forecast/providers/{weather-provider,open-meteo.provider}.ts`, `weather-forecast/repositories/weather-cache.repository.ts`, `weather-forecast/repositories/apiary-location.repository.ts` (arılık kullanıcının JWT'siyle, RLS altında okunur), `weather-forecast/tests/*.test.ts`, `supabase/functions/_shared/config.ts` (`WEATHER_PROVIDER`, `WEATHER_CACHE_TTL_MINUTES`), `supabase/config.toml` (`[functions.weather-forecast]`), `supabase/tests/database/{weather_cache_test,sync_test}.sql`
- **Bağımlılıklar**: T0.4, T2.2
- **Kabul Kriterleri**:
  - [x] Route, servis, provider ve repository ayrı dosyalardadır
  - [x] Yeni sağlayıcı eklemek yalnızca yeni bir `*.provider.ts` ve kayıt satırı gerektirir; route ve servis değişmez
  - [x] Önbellek süresi config'den okunur; testlerde provider mock'lanır
- **Notlar**: `GET /weather-forecast/:apiaryId` → `{ apiaryId, provider, fetchedAt, expiresAt, stale, forecast: { timezone, current, hourly (48 saat), daily (8 gün) } }`; hatalar 401/400/404/422 (`apiary_location_missing`)/503 (`weather_unavailable`). Önbellek anahtarı 0,1°'ye yuvarlanmış konumdur; komşu arılıklar aynı satırı paylaşır ve sağlayıcıya yalnızca yuvarlanmış nokta gider. `weather_cache` tablosu kullanıcılara kapalıdır (RLS açık, politika yok); yalnızca `createServiceClient` okur/yazar (Eymen onayı, 2026-12-24). Sağlayıcı hata verirse eski satır `stale: true` ile döner. Test fikstürü Open-Meteo belgesine göre elle yazıldı; gerçek bir yanıtla değiştirilmeli.

### Görev T5.2: İstemci hava servisi ve UI
- **Açıklama**: Tahminleri çeken/önbelleğe alan servis; kart bileşeni ve detay ekranı ayrıdır.
- **Dosyalar**: `src/domain/weather/{weather-forecast,weather-condition,forecast-view}.ts` (yanıt şeması, WMO kodu eşlemesi, ekranda gösterilen hâl), `src/data/api/weather-forecast.client.ts`, `src/services/weather/{ClientWeatherService,weatherForecastCache,index}.ts`, `src/test-utils/{weather-fixtures,weather-view-mock}.ts`, `app/weather/{_layout,[apiaryId]}.tsx`, `app/apiaries/[id]/dashboard.tsx`, `src/features/apiary/screens/ApiaryDashboardScreen.tsx` (`weatherCard` prop'u), `src/features/weather/screens/{WeatherCard,WeatherDetailScreen}.tsx`, `src/features/weather/components/{WeatherWidget,WeatherNotice,CurrentConditions,HourlyForecastList,DailyForecastRow}.tsx`, `src/features/weather/components/weatherTexts.ts`, `src/features/weather/hooks/useWeather.ts`, `src/i18n/tr.json` (`weather`)
- **Bağımlılıklar**: T5.1, T1.4
- **Kabul Kriterleri**:
  - [x] Hava kartı bağımsız bileşen; detay ayrı rota
  - [x] Çevrimdışıyken son tahmin "güncellenme zamanı" ile gösterilir (testle; iOS ve Android'de henüz bakılmadı)
- **Notlar**: Ekransız kısım (2026-12-25): `getClientWeatherService()` → `refresh(apiaryId, { force? })` sonucu `kind` ile döner (`ok` / `offline` + son tahmin / `unavailable` / `location_missing` / `apiary_not_found`), hata fırlatmaz; `getCached(apiaryId)` ve `subscribe` (`useSyncExternalStore` için) önbellekten okur; `refreshAll(apiaryIds)` arka plan işi içindir. Sunucunun önbelleği tazeyken (`expiresAt`) yeniden istek atılmaz. Son tahmin arılık başına `expo-sqlite/kv-store`'da (`weather-forecast/v1/...`) saklanır, yerel veritabanı şemasına girmez; "güncellenme zamanı" `result.fetchedAt`'tir. Konum silinir ya da arılık bulunamazsa eski tahmin silinir. Bağlantı hatası Sentry'ye gitmez, sunucu/sözleşme hatası gider. `clear()` çıkıştan önce (`beforeSignOut`), başka hesapla girişte ve hesap silmede (`wipeLocalData`, `src/services/auth/index.ts`) çağrılır (2026-12-25). **Arayüz (2026-12-25, Faruk/Claude)**: özet panelde hava kartı, basınca `weather/[apiaryId]` detayı (şu an, 24 saat, 8 gün, elle yenileme, Open-Meteo kaynak bağlantısı). Özellikler birbirini import edemediği için kartı (`WeatherCard`) `dashboard` rotası `ApiaryDashboardScreen`'e `weatherCard` prop'uyla verir; T3.7'deki `WeatherCardSlot` ve "yakında" metni kaldırıldı. Ekrana ya da uygulamaya dönülünce yenilenir (önbellek tazeyse istek atılmaz). Saatler ve "bugün" tahminin saat dilimindedir; geçmiş saat ve günler atılır, 2 saatten eski "şu an" yerine o saatin tahmini gösterilir, tahmin bugünü kapsamıyorsa veri yok sayılır.

### Görev T5.3: Hava sinyalleri ve hava kuralları
- **Açıklama**: Hava verisini kural sinyallerine çeviren servis; hava kaynaklı kurallar ayrı dosyalarda.
- **Dosyalar**: `src/domain/weather/weather-signals.ts`, `src/services/weather/WeatherSignalService.ts`, `src/domain/calendar/weather-window.ts` (hava kurallarının ortak hesabı), `src/domain/calendar/rules/{WeatherPostponeRule,FrostWarningRule,HeatWaveRule,StrongWindRule}.ts` (+ testleri), `src/domain/calendar/rules/index.ts` (+ kayıt testi), `src/domain/calendar/RuleContext.ts` (`weather` alanı), `src/services/calendar/{TaskMaterializerService,index}.ts` (`weather` bağımlılığı), `src/i18n/tr.json` (`calendar.rules.weather*`)
- **Bağımlılıklar**: T5.2, T4.5
- **Kabul Kriterleri**:
  - [x] Sinyal hesabı saf domain fonksiyonu; hava kuralları ayrı ve testli
- **Notlar**: `computeWeatherSignals(result, now)` her gün için kovan açmaya uygunluğu (10:00–16:00 saatlerinden birinde ≥ 15 °C, yağışsız, rüzgâr < 25 km/sa; saatlik veri yoksa günlük değerler) ve don (≤ 0 °C), sıcak (≥ 35 °C), kuvvetli rüzgâr (hamle ≥ 60 km/sa) işaretlerini verir; 24 saatten eski tahminden sinyal çıkmaz. Eşikler `WEATHER_THRESHOLDS`'ta, **uzman incelemesi bekliyor**. Kural bağlamına `weather` eklendi (`null` ise hava kuralları susar). Dört kural, hepsi arılık geneli: `weather-postpone` (bugün hava uygun değilse kovan açmayı ilk uygun güne bırak; yalnızca aktif aylarda; `period` bugün), `weather-frost` (3 gün içinde don, yalnızca aktif aylarda; -3 °C'de yüksek), `weather-heat` (35 °C; 38'de yüksek), `weather-wind` (60 km/sa; 80'de yüksek); uyarılar olay gününden bir gün önce başlar, `period` olay günüdür. `getTaskMaterializerService` sinyalleri `getWeatherSignalService()`'ten alır; tahmini arka plan zincirinin `weather` adımı (T5.7, `calendar`'dan önce) yeniler; ileride hava kartı da `refresh` çağırır. Testler yeşil; Android ve iOS'ta denenmedi.

### Görev T5.4: Yerel bildirim planlama ve ayar ekranı
- **Açıklama**: Bildirim planlama/iptal `LocalNotificationService`'te; ayar ekranı ayrı rota.
- **Dosyalar**: `src/services/notifications/LocalNotificationService.ts`, `app/settings/notifications.tsx`, `src/features/settings/screens/NotificationSettingsScreen.tsx`, `src/features/settings/components/{NotificationToggleRow,QuietHoursPicker,TimeStepper}.tsx`, `src/features/settings/hooks/useNotificationSettings.ts` (+ testleri), `app/settings/_layout.tsx`, `src/features/settings/screens/SettingsScreen.tsx` ("Bildirimler" satırı), `src/components/ui/Stepper/Stepper.tsx` (`valueText`), `src/features/onboarding/hooks/useOnboardingStep.ts` (izin verilince `reschedule()`), `src/test-utils/notification-settings-mock.ts`; ayrıca `src/domain/notifications/reminder-plan.ts` (+ test; saf plan: gün, saat, sessiz saatler, ayar şeması), `src/services/notifications/index.ts` (`getLocalNotificationService()`), `eslint.config.js` (yalnızca `src/services/notifications/index.ts` → `i18n` istisnası: bildirim metni servis katmanında çevrilir), `src/i18n/tr.json` (`reminders.*`, `settings.notifications.*`), `src/services/auth/index.ts` (oturumla başlatma, çıkışta silme)
- **Bağımlılıklar**: T4.6, T1.8
- **Kabul Kriterleri**:
  - [x] Planlama ve iptal mantığı ekranlardan tamamen bağımsız; görev değişince bildirim güncellenir (servis ve testleri; cihazda doğrulanmadı)
  - [x] Ayar ekranı ayrı rota (`/settings/notifications`): hatırlatma anahtarı ve saati, sessiz saatler, telefon izni (testleri var; iOS ve Android'de cihazda doğrulanmadı)
- **Notlar**: Servis `getLocalNotificationService()` ile alınır. Her gün için tek hatırlatma kurulur (o günün bütün bekleyen görevleri; ertelenen görev erteleme gününde), kimliği `task-reminder:<YYYY-MM-DD>`; iOS'un 64 bekleyen bildirim sınırına takılmamak için yalnızca önümüzdeki 30 gün (`REMINDER_HORIZON_DAYS`). `reschedule()` işletim sistemindeki listeyi plana uydurur: içeriği ve saati aynı kalan bildirime dokunmaz (`data.fingerprint`), değişeni yeniden kurar, gerekmeyeni siler; başka kaynağın (ör. hava uyarısı) bildirimine dokunmaz (`data.kind`). İzin yoksa ya da hatırlatmalar kapalıysa kurulu hatırlatmalar silinir. Ayarlar (`taskReminders`, `reminderTime` varsayılan 08:00, `quietHours` varsayılan 22:00–07:00 ya da `null`) cihazda `expo-secure-store`'da `notifications.settings` anahtarında JSON; sunucuya gitmez, yerel veritabanı değişmedi. Sessiz saate düşen hatırlatma aynı günde aralığın bitişine kayar (görev gününden sonraya kaymaz). Android'de `task-reminders` kanalı ilk kurulumda açılır. `start()` yerel kayıtları dinler (kayıttan 2 sn sonra yeniden planlar) ve ilk planlamayı yapar; `stop()` dinlemeyi bırakır; `cancelAll()` oturum kapanınca çağrılmalı. `resetSettings()` kaydedilen ayarı siler; başka hesapla girişte ve hesap silmede çağrılır (`wipeLocalData`), aynı hesabın çıkışında ayar kalır (2026-12-25). Oturuma bağlı (`services/auth/index.ts`): yerel veri hesaba hazırlanınca senkronla birlikte `start()`, oturum kapanınca `stop()`; çıkıştan önce `cancelAll()` (push belirteci silmeyle birlikte, birbirini beklemeden). Başka hesaba geçişte eski hesabın hatırlatmaları ilk planlamada silinir (planda yoklar). İzin ilk açılışta, ayar ekranında ya da telefon ayarlarında verilince hatırlatmalar hemen kurulur (`reschedule()`; telefon ayarlarından verildiyse Ayarlar ya da bildirim ekranı açılınca). Ayar ekranı uygulama ayarını ve telefon iznini ayrı gösterir: anahtar açık ama izin yoksa uyarı kartı çıkar (sorulabiliyorsa izin düğmesi, sorulamıyorsa telefon ayarları düğmesi). Saatler `Stepper` ile yarım saatlik adımla değişir ve gece yarısını aşar (`shiftTime`); sessiz saate düşen hatırlatmanın gerçek saati yazılır (`effectiveReminderTime`). Sessiz saatler kapatılıp açılınca varsayılana (22:00–07:00) döner. `updateSettings` kayıtları sıraya koyar; kaydedilemeyen değişiklik ekranda geri alınır. Bildirime dokununca takvime gitme henüz yok. `expo-notifications` config plugin'i (bildirim simgesi) hâlâ eklenmedi.

### Görev T5.5: Push token servisi
- **Açıklama**: Token alma istemcide, kaydetme/silme `push-tokens` Edge Function'ının iki route'unda.
- **Dosyalar**: `supabase/migrations/<zaman>_create_push_tokens.sql`, `supabase/functions/push-tokens/index.ts`, `push-tokens/routes/{register,unregister}.route.ts`, `push-tokens/services/push-token.service.ts`, `push-tokens/repositories/push-token.repository.ts`, `push-tokens/tests/*.test.ts`, `src/data/api/push-tokens.client.ts`, `src/services/notifications/PushNotificationService.ts`, `src/services/notifications/index.ts`, `src/services/auth/{AuthService,index}.ts` (çıkış öncesi kanca), `supabase/tests/database/push_tokens_test.sql`, `supabase/config.toml` (`[functions.push-tokens]`)
- **Bağımlılıklar**: T0.5, T1.7
- **Kabul Kriterleri**:
  - [x] Kayıt ve silme ayrı route dosyalarıdır
  - [x] Token yaşam döngüsü `AuthService` olaylarına bağlı (giriş → kaydet, çıkış → sil)
- **Durum (2026-12-25)**: `push_tokens` tablosu (belirteç birincil anahtar, `auth.users`'a `on delete cascade`), RLS (kullanıcı yalnızca kendi belirtecini görür/siler; yazma yalnızca `register_push_token` ile, belirteç hesap değişince yeni hesaba taşınır) ve pgTAP testi; `POST /push-tokens` ve `DELETE /push-tokens/:token` route'ları ve Deno testleri; istemci ve `PushNotificationService` (izin varsa girişte ve her açılışta kaydeder, `AuthService.signOut` öncesi siler, izin istemez). Cihazda bakılacak: gerçek telefonda belirteç alınıyor ve tabloya düşüyor mu (EAS proje kimliği gerekir). İzin ilk açılışta verildiyse `register()`'ın o anda çağrılması T5.4/T1.8 ekranına kaldı (şimdilik bir sonraki açılışta kaydolur).

### Görev T5.6: `weather-alerts` Edge Function'ı
- **Açıklama**: Cron ile tetiklenen route; eşik değerlendirme ve push gönderimi ayrı servisler.
- **Dosyalar**: `supabase/functions/weather-alerts/index.ts`, `weather-alerts/routes/run.route.ts`, `weather-alerts/services/{alert-evaluator,push-sender,alert-run}.service.ts` (`alert-run`: ikisini sırayla çağıran çalışma), `weather-alerts/repositories/{alert-subscription,push-token,weather-cache}.repository.ts`, `weather-alerts/providers/expo-push.provider.ts`, `weather-alerts/tests/*.test.ts`, `supabase/migrations/<zaman>_schedule_weather_alerts.sql`; ayrıca `supabase/functions/_shared/auth/require-cron-secret.ts` (cron uçlarının ortak doğrulaması), `supabase/functions/_shared/config.ts` (`CRON_SECRET`), `supabase/config.toml` (`[functions.weather-alerts]`, `verify_jwt = false`), `supabase/tests/database/weather_alerts_schedule_test.sql`, `docs/SECURITY.md` (§2)
- **Bağımlılıklar**: T5.1, T5.5, T5.3
- **Kabul Kriterleri**:
  - [x] Değerlendirme ve gönderim servisleri birbirinden bağımsız; ikisi de mock'larla testli
  - [x] Route yalnızca cron gizli anahtarıyla çağrılabilir (`x-cron-secret` = `CRON_SECRET`; sunucuda anahtar yoksa ya da 32 karakterden kısaysa 503, yanlışsa 401)
- **Notlar (2026-12-25, Eymen/Claude)**: pg_cron her gün 15:00 UTC'de (Türkiye 18:00) `private.invoke_weather_alerts()`'ı çalıştırır; bu da Vault'taki `weather_alerts_url` ve `cron_secret` ile `POST /weather-alerts/run`'ı pg_net'le çağırır (ikisi yoksa hiçbir şey göndermez). Çalışma: konumlu ve silinmemiş bütün arılıklar → `weather_cache`'teki en yeni kayıt (ızgara anahtarı `weather-forecast` ile aynı) → yarının (tahminin saat diliminde) günlük tahmini → don (≤ 0 °C, yalnızca Mart–Ekim), aşırı sıcak (≥ 35 °C), kuvvetli rüzgâr (hamle ≥ 60 km/sa); eşikler istemcideki `WEATHER_THRESHOLDS` ile aynı, **uzman incelemesi bekliyor**. Kullanıcının bütün arılıklarındaki uyarılar tek bildirimde toplanır ve her belirtecine gönderilir (`data.kind = 'weather-alert'`). Fonksiyon sağlayıcıyı çağırmaz ve önbelleğe yazmaz: tahmin 24 saatten eskiyse ya da önbellekte yoksa o arılık atlanır (yanıtta `noForecast`, `skipped`); önbelleği istemcinin arka plan işi (T5.7 `weather` adımı) ve hava ekranı tazeler. Expo "DeviceNotRegistered" derse belirteç `push_tokens`'tan silinir. Bütün kullanıcıların arılık ve belirteçleri `createServiceClient` ile okunur (ölü belirteç silme dahil, 2026-12-25'te Eymen onayladı). Cihazdaki bildirim ayarları (sessiz saatler, hatırlatma kapalı) sunucuya gitmediği için push'a uygulanmaz; Android'de bildirim varsayılan kanala düşer. Bildirime dokununca bir ekrana gitme yok. **Panelde yapılacak (dev ve prod):** `CRON_SECRET` Edge Function sırrı ve Vault'ta iki sır (PR açıklamasında). Deno testleri yeşil; pgTAP testi yerelde koşmadı (Docker yok), gerçek Expo gönderimi denenmedi.

### Görev T5.7: Arka plan görev koordinatörü
- **Açıklama**: Periyodik senkron ve takvim güncellemesini sırayla tetikleyen koordinatör.
- **Dosyalar**: `src/services/background/BackgroundTaskService.ts`, `src/services/background/backgroundTasks.ts` (görev kayıtları); ayrıca `src/services/background/index.ts` (`getBackgroundTaskService()`: gerçek adımlar), `app/_layout.tsx` ve `eslint.config.js` (kök düzen görevi paketin başında tanımlar; route istisnası), `src/services/auth/index.ts` (girişte kayıt, çıkıştan önce kaldırma), `app.config.ts` (+ test; `expo-background-task` eklentisi), `package.json` (`expo-background-task`, `expo-task-manager`; Eymen 2026-12-25'te onayladı)
- **Bağımlılıklar**: T1.6, T4.6, T5.4
- **Kabul Kriterleri**:
  - [x] Arka plan işleri servis çağrıları zinciri olarak yapılandırılmış; bir adımın hatası diğerlerini durdurmaz (koordinatör ve testleri)
  - [x] İşletim sistemine periyodik görev kaydı (`backgroundTasks.ts`; cihazda doğrulanmadı)
- **Notlar**: `getBackgroundTaskService().run()` adımları sırayla çalıştırır: `sync` (`getSyncCoordinator().sync()`), `weather` (her arılığın tahmini, `getClientWeatherService().refreshAll`; T5.3 hava kuralları bunu okur), `calendar` (her işletme için `materializeBusiness`), `notifications` (`reschedule()`). Hatalı adım `feature: background`, `operation: <adım>` etiketiyle bildirilir, sonraki adım yine çalışır; `run()` hiç fırlatmaz, adım sonuçlarını (`ok`, süre) döner. Aynı anda tek çalışma; sürerken gelen çağrı aynı sonucu bekler. İşletim sistemi kaydı `backgroundTasks.ts`'te: görev `arici-background-refresh`, en az 6 saatte bir (`BACKGROUND_INTERVAL_MINUTES`; telefon daha seyrek çalıştırabilir, iOS çoğunlukla gece). Tanım kök `_layout.tsx`'te modül düzeyinde yapılır; kayıt girişte (telefon kısıtlıyorsa atlanır), kaldırma çıkıştan önce; kayıt hataları fırlatılmaz, bildirilir. iOS eklentisi `UIBackgroundModes`'a `fetch` ve `processing` ekler; yeni geliştirme derlemesi gerekir. Bilinen risk: uygulama güncellenip hiç açılmadan arka plan görevi çalışırsa yerel migration'lar henüz uygulanmamış olabilir (migration'ı `DatabaseGate` ekranda çalıştırır); o çalışmada adımlar hata verip bildirilir, veri bozulmaz, sonraki açılışta düzelir.

---

## Faz 6: Abonelik, Hukuki, Hesap ve Rota Yönetimi

### Görev T6.1: RevenueCat servis katmanı
- **Açıklama**: Satın alma ve abonelik durumu `SubscriptionService` arkasında; SDK başka yerden import edilmez.
- **Dosyalar**: `src/services/subscription/SubscriptionService.ts`, `src/services/subscription/subscriptionStore.ts`, `src/services/subscription/purchases.ts` (SDK'nın kullanılan kısmının arayüzü), `src/services/subscription/index.ts` (kurulum), `src/services/subscription/subscriptionSession.ts` (oturum bağlantısı), `src/services/auth/index.ts` (bağlantının kurulduğu yer), `src/data/repositories/HiveRepository.ts` (`countActive`), `src/lib/config.ts` (anahtarlar), testleri, `eslint.config.js` (SDK import kuralı)
- **Bağımlılıklar**: T0.5, T1.7, K1
- **Kabul Kriterleri**:
  - [x] RevenueCat SDK yalnızca bu servis tarafından import edilir (lint kuralı: `src/services/subscription/**` dışında `react-native-purchases*` import'u hata verir)
  - [ ] Abonelik durumu tek kaynaktan reaktif olarak okunur (servis ve `subscriptionStore` testli; ekran T6.3'te, cihazda denenmedi)
- **Notlar (2026-12-25, Claude)**: Servis SDK'yı `PurchasesGateway` arayüzüyle alır; gerçek SDK `index.ts`'te bağlanır (`react-native-purchases` ~12.5.1, yeni paket, 2026-12-25'te Eymen onayladı). Anahtar `getConfig()`'ten platforma göre okunur (`EXPO_PUBLIC_REVENUECAT_IOS_KEY` / `_ANDROID_KEY`, açık anahtarlar); anahtar yoksa ya da web'de SDK kurulmaz: durum `unavailable`, plan `free`, uygulama ücretsiz planla çalışır. Expo Go'da SDK önizleme modunda açılır; gerçek satın alma development build ister. Fiyat koda yazılmaz (`getPackages` mağazanın fiyat metnini döndürür); K1 (fiyat, ücretsiz kovan sınırı) hâlâ açık ve kovan sınırı bu serviste yok (T6.2 `QuotaLimitService`). Kota servisi için `ProStatusSource` (`isPro()`, `subscribe()`) dışarı verilir. Vazgeçme ve onay bekleyen ödeme hata değil sonuçtur (`cancelled`, `pending`). Süresi geçmiş yetki (çevrimdışı önbellek) `Clock`'a göre Pro sayılmaz. Oturum bağlantısı (PR 72, `subscriptionSession.ts`): ilk girişte `start(kullanıcı)`, hesap değişince `identify`, oturum kapanınca (çıkış ya da hesap silme) `reset`; adımlar sırayla uygulanır, hatası girişi ya da çıkışı durdurmaz. Hesap silmede RevenueCat'teki müşteri kaydı silinmez (RevenueCat'in gizli REST anahtarını ister); mağaza aboneliğini kullanıcı mağazadan iptal eder, ekran bunu söylemeli (T6.5). Henüz yapılmadı: RevenueCat hesabı, mağaza ürünleri, `pro` yetkisi ve anahtarlar (Eymen); cihazda deneme.

### Görev T6.2: Webhook Edge Function'ı ve kota servisi
- **Açıklama**: Webhook route'u doğrular ve servise iletir; servis yetkiyi DB'de günceller. İstemcide kovan limiti `QuotaLimitService` ile kontrol edilir.
- **Dosyalar**: `supabase/migrations/20261225005000_create_entitlements.sql`, `supabase/tests/database/entitlements_test.sql`, `supabase/tests/database/sync_test.sql` (tablo listesi), `supabase/functions/revenuecat-webhook/index.ts`, `revenuecat-webhook/routes/webhook.route.ts`, `revenuecat-webhook/services/entitlement.service.ts`, `revenuecat-webhook/repositories/entitlement.repository.ts`, `revenuecat-webhook/providers/webhook-secret.provider.ts`, `revenuecat-webhook/tests/*.test.ts`, `supabase/functions/_shared/config.ts` (`REVENUECAT_WEBHOOK_AUTH`), `supabase/config.toml` (`[functions.revenuecat-webhook]`), `supabase/functions/sync/services/sync-push.service.ts` (`quota_exceeded`), `src/data/api/sync.client.ts` ve `src/services/sync/SyncPushService.ts` (`quota_exceeded` tekrar denenir), `src/services/subscription/QuotaLimitService.ts` (+ testleri)
- **Bağımlılıklar**: T6.1, T2.3, T1.2, K1 (sınırın değeri)
- **Kabul Kriterleri**:
  - [x] Route yalnızca imza/yetki doğrular ve veriyi servise verir; DB güncellemesi serviste (repository üzerinden) (2026-12-25; webhook `entitlements`'a service_role ile yazar, Eymen onayı 2026-12-25, `docs/SECURITY.md` §2)
  - [x] Limit sunucuda da zorlanır (istemci atlansa bile `sync/push` reddeder) (2026-12-25; sınır varsayılan kapalı)
  - [ ] K1 kararından sonra sınır yeni bir migration'la açılır ve `DEFAULT_FREE_HIVE_LIMIT` aynı değere getirilir
  - [ ] `QuotaLimitService` kovan ekleme akışına ve T6.1'in "Pro mu" bilgisine bağlanır (T6.1 / T6.3). "Pro mu" ve kovan sayısı bağlandı (`getQuotaLimitService()`, `HiveRepository.countActive`, PR 72); kovan ekleme akışı ve ekran bekliyor
- **Notlar (2026-12-25, Eymen/Claude)**: **Sınır kapalı.** K1 (ücretsiz kovan sayısı) karara bağlanmadığı için `quota_settings.free_hive_limit` boştur ve istemcide `DEFAULT_FREE_HIVE_LIMIT = null`; bu hâlde hiçbir kovan ekleme ya da senkron engellenmez. "5 kovan" yalnızca varsayımdır. Açmak için yeni bir migration: `update public.quota_settings set free_hive_limit = <K1>;`. Kural (sunucu ve istemci aynı): Pro olmayan kullanıcının bütün işletmelerindeki **etkin** kovanlar (silinmemiş, durumu `active`) sınırı geçemez; yeni etkin kovan, silinen kovanı geri alma ve ölü/satılmış kovanı yeniden `active` yapma sınıra takılır; var olan etkin kovanların düzenlenmesi hiç engellenmez (sınırı önceden aşmış kullanıcı verisini kaybetmez). Sunucuda `hives_enforce_quota` tetikleyicisi (`security definer`, sahibe göre advisory lock) reddeder → SQLSTATE `BQ001` → push yanıtında `quota_exceeded`. İstemci bu nedeni **tekrar denenecek** sayar: kayıt outbox'ta kalır, Pro alınınca ya da yer açılınca gider; bağlı denetim kayıtları o arada `missing_parent` ile bekler. Ekran (T6.3) bu durumu kullanıcıya göstermelidir. Pro: `entitlements` tablosunda süresi geçmemiş (ya da süresiz) herhangi bir hak. Kullanıcı yalnızca kendi haklarını okur, yazamaz; kullanıcı silinince hakları da silinir. `QuotaLimitService` "Pro mu" ve "etkin kovan sayısı"nı parametre olarak alır (T6.1 henüz yok); sınır kapalıyken Pro bilgisini hiç sormaz. **Webhook** (`POST /revenuecat-webhook`, `verify_jwt = false`): RevenueCat panelinde tanımlanacak `Authorization` değeri Supabase gizli değeri `REVENUECAT_WEBHOOK_AUTH`'ta durur (en az 16 karakter; repoda değeri yok); tanımlı değilse 503, yanlışsa 401. Olaylar `expiration_at_ms`'e göre yazılır; aynı ya da daha eski olay (`last_event_at`) uygulanmaz; TEST, ilgisiz olaylar, anonim ya da veritabanında olmayan kullanıcı 200 ile yok sayılır (RevenueCat tekrar denemesin); TRANSFER hakları yeni kullanıcıya taşır. Kullanıcı kimliği olaydaki ilk UUID kimliktir: T6.1 RevenueCat'e Supabase kullanıcı kimliğiyle `logIn` yapmalıdır. SANDBOX olayları da yazılır (`environment` sütunu). Sonraki adım olarak RevenueCat'in HMAC imzası (`X-RevenueCat-Webhook-Signature`) ya da her olayda `GET /subscribers` ile durum doğrulaması eklenebilir (ek gizli anahtar ister). Yerelde denenen: pgTAP testleri yalnızca Supabase şeması taklit edilmiş düz PostgreSQL 16'da koştu (Docker yok), 18 dosyanın hepsi geçti; Edge Function testleri (143), unit ve ui testleri, typecheck, lint geçti. Cihazda bakılacak bir ekran yok.

### Görev T6.3: Paywall ve abonelik yönetimi
- **Açıklama**: Paywall modal rotası, abonelik detay ekranı ve fiyat kartı ayrı dosyalardır.
- **Dosyalar**: `app/paywall.tsx`, `app/settings/subscription.tsx`, `src/features/subscription/screens/{PaywallScreen,SubscriptionScreen}.tsx`, `src/features/subscription/components/{OfferingCard,FeatureComparisonList,RestorePurchasesButton}.tsx`, `src/features/subscription/hooks/{useOfferings,useSubscriptionStatus}.ts`
- **Bağımlılıklar**: T6.1, T6.2
- **Kabul Kriterleri**:
  - [ ] Paywall bağımsız rota; UI elemanları ayrı bileşenlerde
  - [ ] Satın alma geri yükleme her iki platformda çalışır

### Görev T6.4: Hukuki metin ekranları
- **Açıklama**: Her hukuki doküman ayrı rota ve ayrı Screen; metinler ortak bir görüntüleyici bileşenle gösterilir.
- **Dosyalar**: `app/legal/{privacy,terms,kvkk}.tsx`, `src/features/legal/screens/{PrivacyScreen,TermsScreen,KvkkScreen}.tsx`, `src/features/legal/components/LegalDocumentView.tsx`, `src/features/legal/content/{privacy,terms,kvkk}.tr.md`
- **Bağımlılıklar**: T2.1, T4.8, K4
- **Kabul Kriterleri**:
  - [ ] Her doküman kendi rota ve Screen dosyasında; metin içerikten ayrı dosyada

### Görev T6.5: Hesap silme
- **Açıklama**: Onay ekranı istemcide; silme sunucuda route-service ayrımıyla.
- **Dosyalar**: `app/settings/delete-account.tsx`, `src/features/settings/screens/DeleteAccountScreen.tsx`, `src/features/settings/components/DeleteAccountConfirm.tsx`, `src/data/api/delete-account.client.ts`, `src/data/api/auth.client.ts` (yalnızca yerel çıkış), `src/services/auth/AccountDeletionService.ts`, `src/services/auth/index.ts`, `supabase/functions/delete-account/index.ts`, `delete-account/routes/delete-account.route.ts`, `delete-account/services/account-deletion.service.ts`, `delete-account/repositories/account.repository.ts`, `delete-account/tests/*.test.ts`, `supabase/config.toml` (`[functions.delete-account]`); ekran için ayrıca `src/features/settings/hooks/useDeleteAccount.ts`, `src/features/settings/screens/SettingsScreen.tsx`, `app/settings/_layout.tsx`, `src/i18n/tr.json` (+ testleri)
- **Bağımlılıklar**: T1.7, T5.5, T6.1
- **Kabul Kriterleri**:
  - [x] Silme sunucuda route → service → repository akışıyla yürür; tüm kullanıcı verisi ve push token'ları silinir (2026-12-25, ekransız kısım)
  - [x] İstemcide yerel veritabanı ve oturum temizlenir (`AccountDeletionService`; cihazda henüz denenmedi, ekran yok)
  - [x] Onay ekranı (`DeleteAccountScreen`, `DeleteAccountConfirm`, `useDeleteAccount`, `app/settings/delete-account.tsx`; 2026-12-25; cihazda denenmedi)
  - [ ] Abonelik (T6.1): RevenueCat kaydı silinir, kullanıcıya mağaza aboneliğini iptal etmesi söylenir
- **Notlar (2026-12-25)**: `POST /delete-account`, gövde `{ "confirm": true }` (yoksa 400), yanıt `{ "deleted": true }`. Belirteç ağ geçidinde doğrulandıktan sonra servis onu bir kez daha Auth sunucusuna sorar (`auth.getUser`) ve yalnızca belirtecin sahibini, JWT'deki `sub` ile eşleşirse siler; başka bir kimlik dışarıdan alınmaz. Silme `auth.admin.deleteUser` ile kalıcıdır (soft delete değil); bunun için `createServiceClient` kullanılır (Eymen onayı, 2026-12-25; `docs/SECURITY.md` §2). Tüm tablolar `businesses.owner_id → auth.users` üzerinden `on delete cascade` ile silinir; T5.5 (push token) ve T4.3 (geri bildirim) tabloları da kullanıcıya `on delete cascade` ile bağlanmalıdır. İstemci sırası: sunucuda silme → senkronu durdurma → `LocalDataRepository.wipeAll()` + senkron durumunu sıfırlama → `auth.localDataOwner` kaydını silme → yalnızca yerel çıkış (`signOut('local')`). Sunucu silmezse telefonda hiçbir şey değişmez. Yerel silme başarısız olursa sahiplik kaydı bırakılır, oturum yine kapanır; sonraki girişte veri T1.7 ekindeki kuralla silinir (`localDataCleared: false`). Ekran, gönderilmemiş değişiklik varsa silmeden önce uyarmalıdır (silmeden sonra kaybolurlar). Yerel Supabase'de iki sahte kullanıcıyla denendi: silinen kullanıcının işletme ve arılığı gitti, diğerininki kaldı; ikinci istek 401. Onay ekranı (2026-12-25, Eymen/Claude): Ayarlar'ın en altında kırmızı "Hesabı sil" satırı; ekran sunucudaki ve telefondaki bütün verinin kalıcı silineceğini anlatır, gönderilmemiş kayıt varsa kaybolacağını söyler; silme düğmesi "SİL" yazılınca açılır ("SIL"/"sil" de kabul edilir). Hatalar: internet yok, oturum doğrulanamadı (401; yeniden giriş), diğerleri "tekrar dene"; başarıda servis yerel çıkış yapar, `SessionGate` giriş ekranına götürür ve "Hesabın silindi" uyarısı çıkar. Silme normal çıkışın `beforeSignOut`'undan geçmediği için kurulu görev hatırlatmaları ve arka plan görevi artık `getAccountDeletionService` içinde kaldırılıyor. Android ve iOS'ta denenmedi.

### Görev T6.6: Veri dışa aktarma
- **Açıklama**: CSV derleme servisi ve filtre/indirme ekranı ayrıdır.
- **Dosyalar**: `app/settings/export-data.tsx`, `src/features/settings/screens/ExportDataScreen.tsx`, `src/features/settings/components/ExportFilterForm.tsx`, `src/features/settings/hooks/useDataExport.ts`, `src/services/export/CsvExportService.ts`, `src/services/export/csvExportColumns.ts`, `src/services/export/index.ts`, `src/domain/export/csv-format.ts`, `src/data/repositories/FeedingRepository.ts` (`listByBusiness`); ekran için ayrıca `src/features/settings/components/{ExportDatasetPicker,ExportApiaryPicker,ExportStatusMessage,csvExportTexts}`, `src/features/settings/services/{DataExportService,index}.ts`, `src/features/settings/screens/SettingsScreen.tsx`, `app/settings/_layout.tsx`, `src/i18n/tr.json` (+ testleri)
- **Bağımlılıklar**: T3.6
- **Kabul Kriterleri**:
  - [x] CSV biçimleme saf domain fonksiyonu; üretim ve paylaşım serviste; UI'dan izole
  - [x] Filtre/indirme ekranı (`ExportDataScreen`, `ExportFilterForm`, `useDataExport`, rota; 2026-12-25)
  - [ ] iOS ve Android'de dosya Excel/Drive'da açılır (cihazda bakılacak)
- **Notlar** (2026-12-25, Eymen/Claude; ekransız kısım): `csv-format.ts` Türkçe Excel biçiminde yazar (ayıraç `;`, ondalık `,`, UTF-8 BOM, CRLF); `=`, `+`, `-`, `@` ile başlayan metnin başına `'` konur (CSV enjeksiyonu), dosya adı ASCII (`beslemeler-2026-12-25.csv`). `CsvExportService` beş veri kümesi verir (`hives`, `inspections`, `treatments`, `feedings`, `harvests`), her biri ayrı dosya (paylaşım penceresi tek dosya alır); her satırda arılık adı ve kovan numarası. Süzgeç: arılık (kovanın **bugünkü** arılığına göre; taşınan kovanın eski kayıtları yeni arılıkta görünür) ve tarih aralığı (sınırlar dahil; kovan listesinde yok sayılır). Sıra: tarih, sonra arılık adı ve kovan numarası. `countRows` önizleme sayıları, `exportCsv` ters aralıkta `invalid_range`, kayıt yoksa `empty` döner ve dosya yazmaz. Sütun başlıkları ve kodların okunur adları `CsvExportTexts` ile dışarıdan gelir (servis `i18n` bilmez); ekran bunları `tr.json`'a ekleyip doldurur. İlaçlamada ürün **kodu** yazılır, adı değil (ekran ya da servis referans içerikten ad eşleyebilir). Kraliçe kayıtları, taşımalar ve görevler dışa aktarılmıyor. Gerçek kurulum `getCsvExportService()` (`src/services/export/index.ts`): dosya `expo-file-system` ile önbellek klasörüne UTF-8 yazılır, `expo-sharing` ile `text/csv` olarak paylaşılır. **Yeni paket** (Eymen 2026-12-25'te onayladı): `expo-file-system` (Expo SDK paketi, `expo` zaten ona bağlıydı; yalnızca `package.json`'a yazıldı, `npm install` gerekir). Testler yeşil; cihazda denenmedi (Excel'de `;` ayıraç ve Türkçe harfler, iOS'ta paylaşım penceresinde dosya adı). Ekran (2026-12-25, Eymen/Claude): Ayarlar → "Verileri dışa aktar" (`settings/export-data`); veri kümesi çipleri süzgece uyan kayıt sayısıyla, arılık ("Tüm arılıklar" dahil) ve isteğe bağlı GG.AA.YYYY tarih aralığı; önizleme sayısı, "Bu süzgeçte kayıt yok", hazırlanıyor/bitti/hata satırı ve "CSV oluştur ve paylaş". Sütun başlıkları `tr.json` → `settings.export.columns`, kod adları mevcut hive/inspection/feeding anahtarlarından (`csvExportTexts`). Ayarlar hook'u başka feature'ın servisini import edemediği için süzgecin çevrilmesi ve doğrulanması `src/features/settings/services/DataExportService.ts`'te; `CsvExportService` değişmedi. Önizleme sayısı yalnızca süzgeç değişince yenilenir. Android ve iOS'ta denenmedi: paylaşılan dosyanın Excel'de ve Drive'da açıldığı (`;` ayıraç, Türkçe harfler, iOS'ta dosya adı) cihazda bakılmalı.

---

## Faz 7: Kalite, Beta ve Eş Zamanlı Yayın

### Görev T7.1: Maestro E2E testleri
- **Açıklama**: §1.7 rota haritasındaki kritik yollar için akışlar; her akış ayrı dosyada.
- **Dosyalar**: `e2e/flows/<akış>.yaml` (giriş, onboarding, kovan ekleme, denetim oturumu, takvim, paywall); ortak adımlar `e2e/subflows/*.yaml`, Maestro betikleri `e2e/scripts/*.js`, çalıştırma belgesi `e2e/README.md`
- **Bağımlılıklar**: T4.7, T3.2, T6.3
- **Kabul Kriterleri**:
  - [ ] Kritik kullanıcı yolları hem iOS hem Android'de geçer
  - [x] Giriş, onboarding, kovan ekleme ve denetim oturumu akışları yazıldı (`login`, `onboarding`, `add-hive`, `inspection-session`)
  - [ ] Takvim akışı (T4.7 ekranı bekleniyor)
  - [ ] Paywall akışı (T6.3 ekranı bekleniyor)
- **Notlar** (2026-12-25): Akışlar yalnızca yerel Supabase'e karşı koşar; giriş kodu Mailpit'in API'sinden okunur (`e2e/scripts/fetch-otp.js`), her akış yeni bir kullanıcıyla sıfırdan başlar. Ekranlar `tr.json` metinleri ve erişilebilirlik etiketleriyle bulunur; uygulama koduna `testID` eklenmedi. `maestro check-syntax` temiz, Mailpit betiği sahte sunucuya karşı denendi; **akışlar henüz bir emülatörde ya da simülatörde koşturulmadı**. CI'a eklenmedi (`.github/workflows` değişikliği onay ister); iOS doğrulaması Mac ister.

### Görev T7.2: Çevrimdışı ve çoklu cihaz testleri
- **Açıklama**: Senkron servislerinin uçak modu, ağ değişimi ve iki cihazda eş zamanlı düzenleme senaryolarında doğrulanması.
- **Dosyalar**: `src/services/sync/__scenarios__/*.test.ts`, `docs/test-plans/offline.md`; ayrıca `src/test-utils/sync-scenario.ts` (sahte `sync` sunucusu ve cihaz kurulumu; kapsam ölçümünün dışında kalsın diye `test-utils`'te)
- **Bağımlılıklar**: T1.6, T3.2, T4.6
- **Kabul Kriterleri**:
  - [x] Push/pull servisleri veri kaybı olmadan senkronizasyonu tamamlar; LWW sonuçları beklenene uyar (22 otomatik senaryo: uçak modu, ağ değişimi, iki cihaz, yanlış cihaz saati)
- **Notlar** (2026-12-25): Senaryolar gerçek repository'ler, push/pull servisleri, koordinatör ve `createSyncClient` ile, bellekte çalışan sahte sunucuya karşı koşar; senkron koduna dokunulmadı, testler hata bulmadı. Kayıt düzeyinde LWW'nin bilinen sonuçları belgede (C1: aynı kayda iki cihazdan farklı alan yazılırsa sonra yazanın satırı kazanır, diğerinin alanı kaybolur; C5: silmeyi görmemiş sonraki düzenleme kaydı geri getirir; C9: saati geri telefonun düzenlemesi yenilir); değiştirmek ürün kararıdır. Pull imleci için sunucudaki işletme kilidi tek işletmede yeterli; bir hesap birden çok işletmenin sahibi olursa yeniden bakılmalı (belge, son bölüm). Cihazda elle denenecek 5 adım belgede, **iOS ve Android'de denenmedi**.

### Görev T7.3: Performans ve render optimizasyonu
- **Açıklama**: Bileşenlerin `React.memo` ve liste optimizasyonları incelenir; 200 kovanlık veri setiyle profilleme.
- **Dosyalar**: `scripts/seed-large-dataset.ts`, `docs/perf/report.md`
- **Bağımlılıklar**: T4.7, T3.6
- **Kabul Kriterleri**:
  - [ ] Liste ve detay ekranlarında gereksiz yeniden çizim yok (React DevTools Profiler ile doğrulanmış)
  - [ ] Soğuk açılış ve liste kaydırma hedefleri rapora yazılmış ve karşılanmış

### Görev T7.4: İzinler, gizlilik manifesti ve erişilebilirlik
- **Açıklama**: İzin metinleri, iOS gizlilik manifesti ve tüm bileşenlerin VoiceOver/TalkBack etiketleri denetlenir.
- **Dosyalar**: `app.config.ts` (izin metinleri, privacy manifest), `docs/a11y-checklist.md`
- **Bağımlılıklar**: T2.8, T5.4, T6.1, T0.7
- **Kabul Kriterleri**:
  - [ ] Tüm UI bileşenlerinde erişilebilirlik etiketleri tam; RNTL testleri rol/etiketle sorgular

### Görev T7.5: Mağaza meta verileri ve formlar
- **Açıklama**: Ekran görüntüleri, açıklamalar ve veri güvenliği formları.
- **Dosyalar**: `store/README.md` (veri akışı envanteri, açık boşluklar), `store/ios/*`, `store/android/*`, `.gitignore` (`store/ios/` ve `store/android/` yerel derleme klasörü kuralından ayrık)
- **Bağımlılıklar**: T6.4, T7.4
- **Kabul Kriterleri**:
  - [x] Türkçe mağaza metinleri taslağı: ad, alt başlık, kısa/tam açıklama, anahtar kelimeler, kategori, yaş/içerik derecelendirmesi, inceleme notu (`store/ios/metadata.tr.md`, `store/android/listing.tr.md`; 2026-12-25). Yalnızca `main`'deki özellikler anlatılır; hava, takvim, bildirim ayarları ve Pro yok
  - [x] App Store gizlilik ve Play veri güvenliği cevapları koddaki veri akışından, her cevabın dayanağıyla (`store/ios/app-privacy.md`, `store/android/data-safety.md`; 2026-12-25)
  - [x] Ekran görüntüsü listesi (`store/ios/screenshots.md`, `store/android/screenshots.md`)
  - [ ] Boşluklar dolduruldu: K1 (fiyat), K2 (şirket adı, destek adresi, mağaza hesapları), K4 + T6.4 (gizlilik politikası URL'si), hesap silme web adresi, inceleme hesabı, uygulama simgesi, Sentry'de IP saklamanın kapatılması (`store/README.md` → Açık boşluklar)
  - [ ] Ekran görüntüleri cihazda çekildi (iOS 6,9", Android telefon) ve öne çıkan grafik hazır
  - [ ] Formlar abonelik (T6.1–T6.3) ve hava uyarısı push'u (T5.6) geldikten sonra yeniden okundu; panellere girildi
  - [ ] App Store ve Google Play hazırlıkları tamam; veri güvenliği formu gerçek veri akışıyla tutarlı

### Görev T7.6: Kapalı beta
- **Açıklama**: TestFlight ve Play Console kapalı test kanallarına yükleme.
- **Bağımlılıklar**: T7.1, T7.5, T4.3
- **Kabul Kriterleri**:
  - [ ] Beta arıcı grubu sahada test yürütür; crash-free oranı > %99

### Görev T7.7: Eş zamanlı mağaza yayını
- **Açıklama**: iOS ve Android production sürümü.
- **Bağımlılıklar**: T7.6, T6.5, T6.6, K3
- **Kabul Kriterleri**:
  - [ ] Mağazalarda canlıya çıkış eş zamanlı tamamlanır

### Görev T7.8: Yayın sonrası izleme
- **Açıklama**: Sentry, Edge Function log'ları ve servis sağlık metriklerinin izlenmesi.
- **Dosyalar**: `docs/runbooks/<olay>.md` — `README.md` (nereye bakılır, log mesajları, alarm listesi A1–A10, kurulum adımları), `senkron-hatasi.md`, `giris-kodu-gelmiyor.md`, `edge-function-hatasi.md`, `hava-saglayicisi-kapali.md`, `takilan-yukleme.md`, `ekran-hatasi.md`
- **Bağımlılıklar**: T7.7
- **Kabul Kriterleri**:
  - [x] Her alarmın runbook'u var (2026-12-25; koddaki log mesajları, `health` ve Sentry etiketlerine göre yazıldı)
  - [ ] Ekran, servis ve backend route seviyesinde hata alarmları devrede (Sentry hesabı yok; kurulum adımları `docs/runbooks/README.md` §4, Eymen)
- **Notlar**: Yayından önce yapılabilen kısım tamam: rehberler ve kurulacak alarmların listesi. Açık olanlar (Eymen): Sentry hesabı ve DSN, kaynak haritası eklentisi (`app.config.ts`, onay ister), Sentry issue/crash-free alarmları, sunucu log'ları için Supabase log drain kararı (Pro plan, ücretli) ya da günlük elle bakma, `health` için dış uptime izleyicisi (zamanlanmış GitHub Actions işi istenirse `.github/workflows` onayıyla ayrı PR), alarmın kime gideceği. Sentry'ye giden veri genişletilmedi; yeni etiket önerilmedi. Sunucu log'ları bugün yalnızca hata ve uyarıda yazılır (`unhandled_error`, `health_degraded`, `weather_*`, `account_*`); istek sayısı ve süre metrikleri `function_edge_logs`'tan okunur.

---

## Faz 8: Yeni Diller ve Ülkeler (öneri)

**Durum:** Eymen'in onayını bekliyor (K6). Onaydan önce başlanmaz; onayda çıkarılan dil ya da görev buradan silinir. Gerekçe, ülke tablosu ve kaynaklar: `docs/DIL_ONERISI.md`.

### Görev T8.1: Çok dil altyapısı ve İngilizce
- **Açıklama**: Uygulama telefonun dilinde açılır, Ayarlar'dan değiştirilebilir; desteklenmeyen dilde İngilizce görünür. Türkçeye sabit biçimler seçili dile bağlanır.
- **Dosyalar**: `src/i18n/{index.ts,en.json}`, `src/lib/format.ts`, `app/settings/language.tsx`, `src/features/settings/screens/{LanguageScreen,SettingsScreen}.tsx`, `src/services/preferences/*` (yeni), `src/services/speech/SpeechService.ts`, `src/services/export/CsvExportService.ts`, `src/domain/export/csv-format.ts`, `src/domain/{calendar/agenda,hive/hive-filter,notifications/reminder-plan}.ts`, `app.config.ts` (izin metinleri), `supabase/templates/login-code.html`, `store/*`. Telefon dilini okumak yeni paket (`expo-localization`) gerektirebilir; başlarken onay alınır
- **Bağımlılıklar**: K6, T7.7 (öneri: Türkçe yayından sonra)
- **Not**: Türkiye dışında tanıtılmaz; önce T8.2 biter
- **Kabul Kriterleri**:
  - [ ] Dil seçimi kalıcı; Türkçe kullanıcıda hiçbir metin ve biçim değişmez
  - [ ] Bir dilde eksik ya da fazla anahtar, uyuşmayan `{{değişken}}` testte yakalanır
  - [ ] Tarih, ondalık, sıralama, çoğul, sesli not ve CSV seçili dile uyar
  - [ ] İngilizce metinleri o dili bilen bir arıcı okudu; Android ve iOS'ta taşma yok

### Görev T8.2: Ülkeye göre takvim ve ilaç altyapısı
- **Açıklama**: Arılığın ülkesi olur; iklim profili, nektar bitkileri, ilaç listesi ve takvim kuralları o ülkenin içeriğinden okunur. İçeriği onaylanmamış ülkede takvim önerileri ve hazır ilaç listesi kapalıdır, ekranda nedeni yazar; Türkiye içeriği yedek olarak kullanılmaz.
- **Dosyalar**: `src/domain/entities/apiary.ts`, `src/data/db/schema/apiaries.ts` ve `drizzle/*` (yeni), `supabase/migrations/<zaman>_<ad>.sql` (yeni; arılığa ülke, referans öğelerine ülke), `supabase/functions/{sync,reference-content}/**`, `src/domain/reference/{climate-profile,nectar-flow,treatment-product}.ts`, `src/domain/calendar/{season,RuleContext}.ts`, `src/domain/calendar/rules/*`, `src/services/calendar/*`, `src/features/apiary/**` (ülke seçimi), `src/features/treatment/components/TreatmentProductPicker.tsx`
- **Bağımlılıklar**: T8.1, T4.8
- **Kabul Kriterleri**:
  - [ ] Türkiye'deki mevcut arılıklarda öneriler ve ilaç listesi değişmez (testle)
  - [ ] Ülke telefonun dilinden bağımsız; ülke değişince görevler yeniden üretilir, arıcının kapattıkları geri gelmez
  - [ ] Güney yarımküre arılığında mevsim ayları doğru (Arjantin örneğiyle test)
  - [ ] Bir kural ülkeye göre kapatılabilir (ör. Brezilya'da varroa ilaçlama önerisi)
  - [ ] İçeriği onaylanmamış ülkede takvim önerisi ve ilaç önerisi çıkmaz; ilaç elle girilebilir

### Görev T8.3: Ülke içerikleri
- **Açıklama**: Her ülke için iklim bölgeleri ve ayları, nektar bitkileri, ruhsatlı ilaçlar (etken madde, doz, arınma) ve uymayan kurallar derlenir. Önerilen sıra: ABD, Arjantin, Meksika, Brezilya, Rusya; Hindistan, Etiyopya ve Tanzanya yerel uzman bulununca. Her ülke ayrı PR.
- **Dosyalar**: `docs/icerik/<ülke>/*.csv`, `docs/icerik/README.md`, `supabase/seed/reference/*`
- **Bağımlılıklar**: T8.2; ülke başına veteriner hekim ve arıcılık uzmanı
- **Kabul Kriterleri**:
  - [ ] Her satırın kaynağı var; doz ve arınma yalnızca ruhsatlı etiketten, bilinmeyen değer boş
  - [ ] İlaç satırlarını o ülkenin veteriner hekimi, takvimi o ülkeden bir arıcılık uzmanı onayladı
  - [ ] Örnek arılıkta bir yıllık öneriler uzmanla birlikte gözden geçirildi
  - [ ] Ruhsat değişikliklerini kimin, ne sıklıkla izleyeceği yazılı

### Görev T8.4: İspanyolca, Rusça, Portekizce (Brezilya), Svahili
- **Açıklama**: Bugünkü yazı tipiyle (Nunito) yazılabilen diller. Her dil ayrı PR.
- **Dosyalar**: `src/i18n/{es,ru,pt-BR,sw}.json`, `src/i18n/index.ts` (kayıt), `store/*`
- **Bağımlılıklar**: T8.1; ülke tanıtımı için o ülkenin T8.3 içeriği
- **Kabul Kriterleri**:
  - [ ] Her dilin metinlerini o dili bilen bir arıcı okudu
  - [ ] En uzun metinlerle düğme, sekme ve kartlarda taşma yok (Android ve iOS)

### Görev T8.5: Hintçe ve Amharca
- **Açıklama**: Nunito'da bu yazılar yok; dile göre yazı tipi seçilir.
- **Dosyalar**: `src/i18n/{hi,am}.json`, `src/i18n/index.ts`, `src/theme/typography.ts`, `docs/tasarim/MOBILE-DESIGN.md` (yazı tipi kararı), `store/*`
- **Bağımlılıklar**: T8.1; ülke tanıtımı için o ülkenin T8.3 içeriği
- **Kabul Kriterleri**:
  - [ ] Yazı tipi kararı tasarım belgesinde; uygulama boyutundaki artış ölçüldü
  - [ ] Her dilin metinlerini o dili bilen bir arıcı okudu; Android ve iOS'ta kutu (□) ya da kesik harf yok
