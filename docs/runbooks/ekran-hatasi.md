# Ekran hatası (ve diğer servis hataları)

Bir ekran çizilirken hata çıktı; kullanıcı rota grubunun hata ekranını ("Tekrar dene" düğmesiyle) görüyor. Her rota grubu Expo Router'ın `ErrorBoundary`'siyle sarılıdır (`app/**/_layout.tsx`, `src/components/ui/ErrorBoundary/ErrorBoundary.tsx`) ve hatayı `reportScreenError('<grup>')` ile bildirir. Kayıtlar telefonda olduğu için veri kaybolmaz; ama kullanıcı o ekrana giremez.

## Belirtiler
- **Sentry:** `layer:screen`, `feature` = rota grubu (`root`, `auth`, `tabs`, `apiary`, `hive`, `inspection`, `treatment`, `feeding`, `harvest`, `settings`, `onboarding`). Alarm A1, A2.
- **Crash-free oranı düşüyor** (A6): ErrorBoundary'nin yakalamadığı, uygulamayı kapatan çökmeler (yerel modül, bellek). Bunlar `layer` etiketi taşımayabilir.

## İlk 15 dakika
1. Sentry issue'sunda: hangi sürüm (`release`), hangi ortam, hangi işletim sistemi ve kaç kullanıcı? Tek platformsa (yalnızca Android ya da yalnızca iOS) yerel bir modül ya da platform farkı şüphelidir.
2. Yığın izinde bizim dosyalarımızdan ilk satıra bak (`src/features/<özellik>/…`). Kaynak haritası yüklenmemişse (README §4 adım 2) satırlar okunmaz; `feature` etiketi ve hata mesajı ile ilerle.
3. Breadcrumb'larda (dokunma izleri) hata öncesi hangi ekrandan gelindiğine bak; aynı yolu `preview` derlemesinde ya da Expo Go'da tekrarla.
4. Yeni sürümle başladıysa: mağazada aşamalı yayın açıksa durdurulur; düzeltme yeni sürümle gelir (bugün uygulamada uzaktan özellik kapatma yok).
5. Hata belirli bir kayıttan geliyorsa (ör. bozuk tarih alanı) şema doğrulaması eksik olabilir; kaydı kullanıcıdan istemeden, hata mesajındaki alandan yola çıkarak test yaz.

## Servis hatası (`layer:service` / `repository`, sync/auth/weather dışı)
Etiketteki `feature` ve `operation` hatanın çıktığı servisi ve metodu söyler: `withServiceErrors(XService, { feature })`. Örnekler: `notifications` (`reschedule`: yerel hatırlatmalar yeniden kurulamadı), `background` (arka plan görevi adımı), `calendar` (`Takvim kuralı başarısız: <kural> (<neden>)`: tek bir kural atlandı, diğer görevler üretildi), `reference` (`flushFeedback`), `speech`, `export`, `location`, `onboarding`, `apiary`/`hive`/… (yerel SQLite yazma/okuma). Aynı adımlar: sürüm, platform, kullanıcı sayısı, yığın izi; yerelde servis testine hatayı üreten bir örnek eklenir.

## Kapanış
- Düzeltme sürümünde issue "Resolved in next release" işaretlenir; geri gelirse A2 haber verir.
- Hatayı yakalayan bir test (`<dosya>.test.ts(x)`) eklendi.
