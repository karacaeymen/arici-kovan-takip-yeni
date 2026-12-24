---
name: verify
description: Bu repoda yapılan bir değişikliği uçtan uca doğrulama yolu. Kod, test, şema, Edge Function ya da ekran değiştirdikten sonra, PR açmadan veya "bitti" demeden önce kullan. Hangi komutların hangi değişiklikte koşacağını, CI'daki 6 kontrolün yerelde nasıl çalıştırılacağını, ekranın web önizlemesiyle nasıl görüleceğini ve cihazda kimin neye bakacağını söyler.
---

# Doğrulama (verify)

Bu skill, bir değişikliğin gerçekten çalıştığını göstermenin yoludur. Amaç: Claude "bitti" demeden önce kendi kontrolünü yapsın, yapamadığı kısmı da açıkça söylesin.

Kurallar `CLAUDE.md`'dedir ve bu skill'den önce gelir. Özellikle: bir görev, kabul kriterleri **iOS ve Android'de** doğrulanmadan tamamlanmış sayılmaz (`CLAUDE.md` → Çalışma düzeni 2). Bu skill'deki adımlar o cihaz kontrolünün yerini tutmaz; onu daraltır.

## 1. Hazırlık

```bash
npm ci --no-audit --no-fund   # CI'daki kurulumla aynı (.github/actions/setup), Node 22
```

Node 22 kullanılır (CI böyle; README "20+" der). `package-lock.json` değişmediyse `npm ci` yeterlidir; yeni paket eklemek `CLAUDE.md` gereği önce `TODO.md`'ye yazılır ve kullanıcıya sorulur.

## 2. CI'daki 6 kontrol (her değişiklikte)

`main` korumalıdır ve şu altı iş geçmeden merge edilemez (`.github/workflows/ci.yml`). Yerelde aynı komutlar:

| CI işi | Komut | Ne zaman şart |
|---|---|---|
| `lint` | `npm run lint && npm run format:check` | her zaman |
| `typecheck` | `npm run typecheck` | her zaman |
| `test-unit` | `npm run test:unit -- --ci` | her zaman |
| `test-ui` | `npm run test:ui -- --ci` | ekran, bileşen ya da hook değiştiyse (zaten hızlı; her zaman koşmak iyi) |
| `test-functions` | `npx deno check --config supabase/functions/deno.json supabase/functions/*/index.ts && npm run test:functions` | `supabase/functions/**` değiştiyse |
| `test-db` | `npx supabase db start && npx supabase test db; npx supabase stop --no-backup` | `supabase/migrations/**` ya da `supabase/tests/**` değiştiyse; Docker gerekir |

Ek olarak servis veya domain değiştiyse kapsam eşiği: `npm run test:coverage` (domain < %90 ya da servis < %80 satır ise hata verir).

2026-12-24'te Claude'un bulut ortamında `npm ci` sonrası ilk beş komut yerelde koştu ve geçti (typecheck, lint + format, 745 unit, 423 ui, 52 Edge Function testi). `test-db` orada koşmadı: `docker` komutu var ama Docker arka planda çalışmıyor (`/var/run/docker.sock` yok).

Ortamda Docker yoksa `test-db` yerelde koşamaz; bunu raporda söyle ve PR'daki CI sonucuna bak. Deno `devDependencies`'te olduğu için `npx deno` ayrıca kurulum istemez.

Sıra önerisi: önce `typecheck` ve `lint` (en hızlı hatayı onlar bulur), sonra testler. Bir kontrol kırmızıysa düzeltmeden devam etme; testi atlamak, `skip` eklemek ya da kuralı kapatmak çözüm değildir.

## 3. Değişikliğe göre ek kontroller

- **Yeni ya da değişen ekran/bileşen:** yanına `<dosya>.test.tsx` yazılır, `@/test-utils/render` içindeki `renderWithProviders` ile. `app/**` altına test konmaz. Kullanıcıya görünen metin `src/i18n/tr.json`'dan gelmeli; sabit Türkçe metin lint'te yakalanmaz, gözle bak.
- **Tasarım değişikliği:** renk, yazı, köşe, gölge ve boşluk yalnızca `src/theme/*`'tan gelir. Değişen dosyada sabit bir renk kodu (`#…`, `rgba(`) var mı bak: `git diff main -- src | grep -nE "#[0-9A-Fa-f]{3,8}\b|rgba?\("` (`src/theme/` dışında çıkan her satır şüphelidir). Kurallar `docs/DESIGN.md`'de.
- **Animasyon:** `useReducedMotion` ile "hareketi azalt" açıkken oynamadığını gösteren bir test olmalı (örnek: `src/components/ui/Motion/Motion.test.tsx`).
- **Veritabanı:** her değişiklik yeni bir `supabase/migrations/<zaman>_<ad>.sql`; eski migration düzenlenmez. Yeni tablo RLS'siz kalmamalı; `supabase/tests/database/` altına pgTAP testi eklenir.
- **Yerel şema (Drizzle):** `npm run db:generate` ile üretilen dosyalar `drizzle/` altında commit'lenir.
- **Katman kuralı:** `npm run lint` `eslint-plugin-boundaries` ve `max-lines` ile import yönlerini ve dosya boylarını zorlar. Lint hatasını kuralı gevşeterek değil, kodu doğru katmana taşıyarak çöz.

## 4. Ekranı görmek (web önizleme)

> **Durum (2026-12-24, Claude'un bulut ortamında denendi):** web derlemesi çalışıyor, sayfanın tarayıcıda doğru çizildiği **henüz görülmedi**. `docs/tasarim/MOBILE-DESIGN.md` "web yok" der; web yalnızca geliştirirken bakmak içindir. `metro.config.js` web için hazırlık içerir (`expo-secure-store` → `web-shims/`, `expo-sqlite` için COOP/COEP başlıkları).

```bash
cp .env.example .env.local    # EXPO_PUBLIC_SUPABASE_URL ve EXPO_PUBLIC_SUPABASE_ANON_KEY dolu olmalı
npm run web                   # expo start --web, http://localhost:8081
# Etkileşimsiz ortamda (CI, bulut oturumu): CI=1 npx expo start --web --port 8081
# Sunucusuz tek seferlik derleme: npx expo export --platform web --output-dir /tmp/webdist
```

Denenenler ve sonuçları:
- `CI=1 npx expo start --web --port 8081`: sayfa 200 döner, `Cross-Origin-Opener-Policy` ve `Cross-Origin-Embedder-Policy` başlıkları gelir, `expo-router/entry.bundle?platform=web…` derlenir (yaklaşık 12 MB, geliştirme modu). Yalnızca derlemeyi görmek için `.env.local`'a yer tutucu değerler yetiyor (ör. `http://127.0.0.1:54321` ve herhangi bir metin); bunlarla giriş yapılamaz.
- `npx expo export --platform web` hatasız biter, her rota için ayrı parça üretir.
- `expo-router` için "invalid package.json configuration" uyarısı çıkıyor; derlemeyi durdurmuyor.
- Expo CLI `api.expo.dev` / `cdp.expo.dev`'e ulaşmaya çalışıyor; ağ kısıtlı ortamda bu bağlantılar reddediliyor ama derleme yine bitiyor.
- **Ekran görüntüsü alınamadı:** Claude'un bulut ortamında tarayıcı yok ve Playwright'ın Chromium/Firefox indirmesi ağ ayarları yüzünden engellendi; oturumun tarayıcı aracı da `localhost`'u açamıyor. Tarayıcısı olan bir ortamda (Eymen'in ya da Faruk'un bilgisayarı, Claude Code masaüstü) `npm run web` açılıp bakılmalı ve sonuç buraya yazılmalı.

- `getConfig()` bu iki değişken yoksa açılışta `ConfigError` verir. Yerel değerler `npm run db:start` çıktısındadır (Docker gerekir). Gerçek dev/prod anahtarını bir oturuma ya da dosyaya yazma; `.env.local` git'e girmez.
- Oturum yoksa yalnızca giriş ekranı görünür. Giriş e-posta + kodla yapılır; yerel Supabase'de kod e-postası gerçekten gönderilmez, yerel e-posta test sunucusuna düşer (`supabase/config.toml` → `[local_smtp]`, arayüzü http://localhost:54324).
- Oturumdaki tarayıcı aracı `localhost`'u açabiliyorsa sayfanın ekran görüntüsünü al ve değişen ekranı karşılaştır. Açamıyorsa ekran görüntüsü adımını atla ve raporda söyle.
- Web'de **olmayanlar**: cam bulanıklığı farklı görünebilir (`expo-blur`), sesli not düğmesi görünmez (`expo-speech-recognition` yerel modül), kamera/QR, bildirim, konum izni pencereleri ve yazdırma web'de telefondaki gibi çalışmaz. Web görüntüsü düzeni ve renkleri gösterir; Android'deki yazı tipi, gölge ve animasyon akıcılığını göstermez.

## 5. Cihaz kontrolü (Claude yapamaz)

Claude telefonda uygulama açamaz. Cihaz kontrolü Eymen'e ya da Faruk'a kalır; Claude bunu PR'da ve raporda **ayrı bir liste** olarak verir:

```
Cihazda bakılacaklar (iOS + Android):
- [ ] <ekran>: <ne görülmeli>
- [ ] Hareketi azalt açıkken animasyonlar durmuş mu
- [ ] 1,3 kat yazı büyütmede taşma var mı
```

Expo Go ile açılış: `npm start` → QR. Sesli not, kamera gibi yerel modüller için geliştirme derlemesi gerekir (`npx expo run:android` ya da EAS development build).

Uçtan uca otomatik test (Maestro, `e2e/flows/`) `TODO.md` T7.1'de planlı, henüz yok.

## 6. Rapor

Doğrulama bitince kısa bir özet ver:

1. Koşan komutlar ve sonuçları (geçti / kaldı; kaldıysa ilk hata satırı).
2. Koşamayanlar ve nedeni (ör. Docker yok, web önizleme açılmadı).
3. Cihazda bakılacaklar listesi.
4. `TODO.md` → "Güncel Durum" güncellendi mi (`CLAUDE.md` → Çalışma düzeni 3).

"Testler yeşil" demek yalnızca gerçekten koşan komutlar için geçerlidir. Görmediğin bir şeyi "çalışıyor" diye yazma.
