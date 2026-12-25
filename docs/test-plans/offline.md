# Çevrimdışı ve çoklu cihaz test planı (T7.2)

Senkron motorunun (T1.6) uçak modunda, değişen bağlantıda ve iki telefonda eş zamanlı düzenlemede veri kaybetmediğini ve çakışmaları beklenen şekilde çözdüğünü gösterir. Otomatik senaryolar her CI koşusunda çalışır; cihazda elle bakılacaklar en altta.

## Nasıl çalışır

```bash
npx jest src/services/sync/__scenarios__     # yalnızca senaryolar (~1 sn)
npm run test:unit                            # hepsi
```

Ortam `src/test-utils/sync-scenario.ts`'tedir:

- **Cihaz** (`createDevice`): kendi bellek içi SQLite'ı (telefondakiyle aynı Drizzle migration'ları), kendi saati, ağı ve zamanlayıcısı. Repository'ler, `SyncPushService`, `SyncPullService`, `SyncCoordinator` ve `createSyncClient` gerçektir; yalnızca `functions.invoke` (ağ) ve platform olayları (`expo-network`, `AppState`) sahtedir.
- **Sahte sunucu** (`createFakeSyncServer`): `supabase/migrations/20261029001100_sync_functions.sql`'daki kuralları taklit eder: kayıt düzeyinde LWW (`updatedAt` büyük olan yazılır, eşitse `stale`), güncellemede `id`/`businessId`/`ownerId`/`createdAt` korunur, 10 dk'dan fazla ileri saat `clock_skew`, ebeveyn yoksa `missing_parent`, her yazmada artan `sync_seq` ve `limit + 1` ile sayfalama, zaman damgaları Postgres biçiminde (`…+00:00`, sondaki sıfırlar yok).
- **Ağ arızaları**: `setOnline(false)` (uçak modu; açılınca ağ olayı tetiklenir), `failNext('push' | 'pull', 'drop-request' | 'drop-response')` (istek gitmeden ya da sunucu yazdıktan sonra kopma), `beforeNextRequest` (istek giderken kullanıcının kayıt yapması).
- Saat elle ilerletilir (`advance`): yerel kayıt beklemesi (3 sn) ve üstel yeniden deneme (2, 4, 8 sn… en fazla 5 dk) gerçek süre beklemeden sınanır.

Sahte sunucu RLS'i ve Postgres'in eşzamanlı işlem davranışını taklit etmez; onlar pgTAP testlerinde (`supabase/tests/database`) ve aşağıdaki "Sahte sunucunun sınamadığı" bölümünde.

## A. Uçak modu — `airplane-mode.test.ts`

| # | Senaryo | Beklenen |
|---|---|---|
| A1 | Çevrimdışıyken işletme, arılık, 3 kovan; bir kovan iki kez düzenlenir, biri silinir; sonra ağ gelir | Çevrimdışıyken hiç istek yok, durum `offline`, bekleme kurulmaz. Kuyrukta kayıt başına tek girdi (5). Ağ gelince tek push + tek pull, kuyruk boş, sunucuda son haller ve silinen kaydın `deletedAt`'i |
| A2 | Çevrimdışıyken uygulama öne gelir, 10 dk geçer | İstek yok, zamanlayıcı yok; ağ gelince gider |
| A3 | 150 kovan (`createMany`), push partisi 40, pull sayfası 25 | 4 push, 7 pull sayfası, imleç 152, hiçbir kayıt eksik değil |
| A4 | Gönderilen kayıt pull'da Postgres biçimiyle geri döner | Yerel kayıt `stale` sayılır, yeniden kuyruğa girmez; sonraki düzenleme damgayı ileri taşır ve kabul edilir |

## B. Ağ değişimi — `network-change.test.ts`

| # | Senaryo | Beklenen |
|---|---|---|
| B1 | Sunucu yazar, yanıt telefona ulaşmadan bağlantı kopar | Durum `error`/`network` (ağ var göründüğü için çevrimdışı değil), 2 sn sonra yeniden gönderim `stale` döner, kuyruk boşalır, sunucuda kopya yok |
| B2 | Push isteği üç kez kopar | Beklemeler 2 sn → 4 sn → 8 sn; dördüncüde tamamlanır, `failureCount` sıfırlanır |
| B3 | Pull'un 2. sayfasında bağlantı kopar | İlk sayfa yerelde ve imleç 10'da kalır; yeniden denemede imleçten devam eder (baştan çekmez); sonunda iki telefon aynı |
| B4 | İstek giderken uçak modu açılır | Durum `offline`, yeniden deneme kurulmaz; ağ gelince tamamlanır |
| B5 | Push yanıtı beklenirken aynı kovan düzenlenir | Yeni hal kaybolmaz: sunucudan dönen eski hal yereli ezmez, yeni hal 3 sn sonra gider |
| B6 | Pull sürerken kovan düzenlenir | Aynı: yerel düzenleme korunur ve gönderilir |
| B7 | Arılık, kovanından sonra düzenlendiği için kuyrukta kovanın arkasına geçer; push partisi 1 | Kovan önce `missing_parent` alır ve kuyrukta kalır (`pending_retry`); 2 sn sonraki denemede yerleşir. Sentry'ye bir şey gitmez |

## C. İki cihaz — `two-devices.test.ts`

Çakışma kuralı **kayıt düzeyinde LWW**: `updatedAt`'i büyük olan cihazın satırının *tamamı* kazanır, alanlar birleştirilmez. Her senaryonun sonunda iki telefonun yerel verisi birbirine ve sunucuya eşittir, kuyruklar boştur.

| # | Senaryo | Beklenen |
|---|---|---|
| C1 | İkisi çevrimdışı; A kovanın adını, 1 dk sonra B aynı kovanın notunu değiştirir | B'nin satırı kazanır: not "B notu", **A'nın verdiği ad kaybolur** (B, A'nın halini görmeden yazdı) |
| C2 | B önce (çevrimdışı), A sonra düzenler; A önce gönderir | A kazanır; B'nin push'u `stale`, B'nin bekleyen eski hali pull'da atılır |
| C3 | Farklı kovanlarda düzenleme ve yeni kovanlar | Hepsi iki telefonda birleşir |
| C4 | İkisi aynı numarayla kovan açar | İkisi de kalır: sunucuda numara benzersizliği yok, telefonda numara önerisi (T2.3) yalnızca yerel veriye bakar |
| C5 | A siler, sonra (silmeyi görmemiş) B düzenler | **Kayıt geri gelir** (`deletedAt` boş): B'nin satırı daha yeni. Ters sırada (önce düzenleme, sonra silme) silme kazanır |
| C6 | İkisi çevrimiçi, kendiliğinden senkronla peş peşe düzenler | Son haller iki telefonda aynı |
| C7 | Yeni telefon (pull sayfası 2) ilk senkronda her şeyi indirir; arılık kovanlarından sonra düzenlenmiş, bir kovan silinmiş | Hepsi yerleşir (yerel SQLite'ta yabancı anahtar yok, sıra sorun değil), silinen görünmez |
| C8 | B'nin saati 15 dk ileri | `clock_skew` ile reddedilir ama kuyrukta kalır; sunucu saati damganın 10 dk gerisine gelince (~5 dk) kabul edilir. Kayıp yok, gecikme var |
| C9 | B'nin saati 30 dk geri; B, A'nın düzenlemesini indirmeden sonra düzenler | **A kazanır** (B'nin damgası daha küçük) |
| C10 | B'nin saati 30 dk geri ama A'nın halini indirdikten sonra düzenler | B kazanır: repository damgayı öncekinden en az 1 ms ileri alır |

C1, C5 ve C9 hata değil, kayıt düzeyinde LWW'nin bilinen sonuçlarıdır; değiştirmek (alan düzeyinde birleştirme, silmeye öncelik, sunucu saatiyle damga) ürün kararıdır.

## Sahte sunucunun sınamadığı: pull imleci ve eşzamanlı işlemler

Pull `sync_seq > imleç` satırlarını döndürür. Postgres'te numara işlem içinde alınır ama satır işlem bitince görünür; düşük numaralı bir satır, yüksek numaralı satır okunduktan sonra görünür olsaydı o cihaza hiç inmezdi. Sunucu bunu `sync_touch` tetikleyicisinde işletme başına `pg_advisory_xact_lock` alarak önler (`20261029000000_sync_base.sql`): aynı işletmeye yazan işlemler sırayla ilerler, numara kilitten sonra alınır. Sahte sunucu tek iş parçacıklı olduğu için bu durumu taklit etmez.

Kalan dar durum: kilit işletme başınadır ve imleç hesap başınadır. Bir hesap **birden çok işletmenin** sahibiyse (RLS `owner_id` ile buna izin veriyor; uygulama şimdilik tek işletme açıyor), iki farklı işletmeye aynı anda yazılırken satır atlanabilir. Çoklu işletme desteği gelirse kilit hesap başına alınmalı ya da pull imlecin biraz gerisinden başlamalı (LWW sayesinde ikinci uygulama zararsız).

## Cihazda elle bakılacaklar (iOS ve Android)

Otomatik senaryolar mantığı doğrular; aşağıdakiler gerçek ağ olaylarının (`expo-network`, `AppState`) tetiklenmesini doğrular. İki telefon aynı hesapla, dev ortamında.

1. **Uçak modu (A1)**: Uçak modunu aç; bir kovan ekle, birini düzenle, birini sil. Şerit "çevrimdışı" demeli, Ayarlar → Senkron durumu bekleyen değişiklikleri göstermeli. Uçak modunu kapat: birkaç saniye içinde şerit kaybolur, bekleyen sayısı 0 olur, diğer telefonda (öne getirince) değişiklikler görünür.
2. **Arka plandan dönüş (A2)**: Çevrimdışıyken kayıt yap, uygulamayı arka plana al, ağı aç, uygulamayı öne getir: senkron kendiliğinden başlar.
3. **Zayıf bağlantı (B1–B2)**: Wi-Fi'ı kapatıp mobil veriyi aç-kapa yaparken kayıt yap; sonunda bekleyen 0 olmalı ve diğer telefonda kopya kovan olmamalı.
4. **Eş zamanlı düzenleme (C1, C2)**: İki telefonu da uçak moduna al; aynı kovanı ikisinde farklı düzenle (önce A, sonra B). Önce A'yı, sonra B'yi çevrimiçi yap; ikisini de öne getir. İki telefonda da B'nin hali görünmeli.
5. **Silme ve düzenleme (C5)**: A'da bir kovanı sil ve senkronla; uçak modundaki B'de aynı kovanı düzenle, sonra ağa bağla: kovan iki telefonda da yeniden görünür (beklenen davranış).

| Kontrol | Android | iOS |
|---|---|---|
| 1. Uçak modu | bekliyor | bekliyor |
| 2. Arka plandan dönüş | bekliyor | bekliyor |
| 3. Zayıf bağlantı | bekliyor | bekliyor |
| 4. Eş zamanlı düzenleme | bekliyor | bekliyor |
| 5. Silme ve düzenleme | bekliyor | bekliyor |

Not: 2026-12-01'de Android/Expo Go'da uçak modu kapanınca kendiliğinden senkron (T1.6) doğrulanmıştı; bu tablo güncel sürüm ve iki telefon içindir.
