# Ürün: Arıcı Kovan Takip

Bu dosya uygulamanın ne için olduğunu ve bugün nerede durduğunu kısaca anlatır. Görevlerin kapsamı, dosya listeleri ve kabul kriterleri için her zaman `TODO.md` esastır; burada yazan bir şey `TODO.md` ile çelişirse `TODO.md` doğrudur ve bu dosya düzeltilir.

Son güncelleme: 2026-12-24 (kaynak: `TODO.md` → Güncel Durum, `app/**` rotaları, `docs/tasarim/MOBILE-DESIGN.md` v5).

## Ne için

Türk arıcıların arılık, kovan, kraliçe, denetim, ilaçlama, besleme ve bal sağımı kayıtlarını **sahada, internetsiz** tutabildiği mobil uygulama (iOS ve Android).

- **Kullanıcı:** çoğunlukla orta yaş ve üstü arıcı; güneş altında, çoğu zaman tek elle, bazen eldivenle kullanır. Bu yüzden büyük dokunma alanları (en az 56), en az 17 punto gövde yazısı ve yüksek kontrast.
- **Dil:** Türkçe; sıcak ama ciddi, "saha ekipmanı" havası.
- **Çevrimdışı önce:** her yazma önce telefondaki SQLite'a ve bir outbox'a gider, senkron arka planda Supabase'e yapılır.
- **Ekip:** Eymen ve Faruk (iş bölümü `docs/YOL_HARITASI.md`).

## Şu an var olan ekranlar

Rotalar `app/**` altında, ekranlar `src/features/*/screens/` altındadır.

| Bölüm | Ekranlar | Rota |
|---|---|---|
| Giriş | E-posta, kod doğrulama | `(auth)/login`, `(auth)/otp-verify` |
| İlk açılış | İşletme adı, ilk arılık, bildirim izni | `onboarding/*` |
| Sekmeler | Ana Sayfa, Arılıklar, Ayarlar | `(tabs)/index`, `(tabs)/apiaries`, `(tabs)/settings` |
| Arılık | Liste, ekle, detay, düzenle, özet panel (istatistik ve uyarılar) | `apiaries/*` |
| Kovan | Liste (arama, filtre, toplu işlem), tekli ve toplu ekleme, detay (özet, hızlı eylemler, zaman çizelgesi), kraliçe, taşıma, QR etiket PDF'i | `hives/*` |
| Denetim | Hızlı denetim formu, toplu denetim oturumu, oturum özeti | `inspections/*` |
| Kayıtlar | İlaçlama (arınma süresi), besleme, bal sağımı (arınma çakışması uyarısı) | `treatments/new`, `feedings/new`, `harvests/new` |
| QR | Kovan etiketini okuyan tarayıcı | `scanner` |
| Ayarlar | Senkron durumu, bildirim ayarları | `settings/sync-status`, `settings/notifications` |

Notlar:
- Ana Sayfa şimdilik iskelet: petek zeminde logo, uçan arı ve "QR okut" düğmesi (`HomeScreen.tsx`).
- `TODO.md`'deki ekranların çoğu testlerle yazıldı ama **iOS ve Android'de henüz denenmedi**; hangisinin cihazda görüldüğü `TODO.md` → Güncel Durum'da tek tek yazılıdır.
- Etiket telefonun kendi kamerasıyla okutulursa uygulama açılır ama `hive/<kimlik>` adresinin rotası olmadığı için kovana gitmez (`TODO.md`, T2.8 notu).

## Henüz olmayanlar

Tasarım v5'te çizildi ama özelliği olmadığı için koda girmedi (`MOBILE-DESIGN.md` → v5 → Risk):

- **Hava kartı** (Ana Sayfa ve arılık özet panelinde). Özet panelde yer tutucu var (`WeatherCardSlot`, "yakında"). Sunucu ve istemci tarafı `TODO.md` T5.1, T5.2.
- **Bugünün görevleri** ve **Takvim** sekmesi. Takvim sekmesi rotası yok; görev ve kural motoru `TODO.md` T4.4–T4.7.
- **Sayaç altıgenleri**, **bal doluluğu**, **kovan gücü** ve kovan detayındaki **dönen arı / petek doluluğu** süsleri.
- Tasarımdaki ayrı **"Kovanlar" sekmesi** (kovan listesi şimdilik arılıktan açılıyor).

`TODO.md`'de planlı, kodu olmayan diğer işler:

- Referans içerik derlemesi ve kural motoru (T4.2–T4.6), sorumluluk reddi (T4.8)
- Sunucudan hava uyarısı gönderimi (T5.6); bildirime dokununca takvime gitme
- Abonelik ve paywall (T6.1–T6.3), hukuki metinler (T6.4), hesap silme (T6.5), veri dışa aktarma (T6.6)
- Uçtan uca testler (Maestro, T7.1), performans, erişilebilirlik ve mağaza yayını (T7.2–T7.8)

`src/features/` altında `calendar`, `weather`, `legal`, `subscription` klasörleri şimdilik boştur (yalnızca `.gitkeep`).

## Açık kararlar

`TODO.md` → Açık Kararlar: Pro fiyatı ve ücretsiz kovan limiti (K1), uygulama kimliği ve mağaza hesapları (K2), hava sağlayıcısı planı (K3), KVKK yurt dışı aktarım görüşü (K4), beta grubu (K5).

## Bu dosyayı güncel tutmak

Yeni bir ekran ya da özellik `main`'e girdiğinde ilgili satırı "Şu an var olan ekranlar"a taşı. Bir şeyden emin değilsen uydurma; "belirsiz" yaz ve `TODO.md`'ye bak.
