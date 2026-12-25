# App Store: ürün sayfası metinleri (Türkçe)

Taslak, 2026-12-25. Dayanak ve "yalnızca var olanı anlat" kuralı için `../README.md`. Karakter sınırları App Store Connect'inkidir; her alanın yanında taslağın uzunluğu yazılı.

## Ad (en çok 30)
```
Arıcı Kovan Takip
```
17 karakter. `app.config.ts` → `name` ile aynı.

## Alt başlık (en çok 30)
```
İnternetsiz arılık defteri
```
26 karakter.

## Tanıtım metni (en çok 170; sürüm göndermeden değiştirilebilir)
```
Kovan, kraliçe, denetim, ilaçlama, besleme ve bal sağımı kayıtların cebinde. Sahada internet olmasa da kaydet; bağlantı gelince kendiliğinden yedeklensin.
```
154 karakter.

## Anahtar kelimeler (en çok 100, virgülle, boşluksuz)
```
arı,arıcılık,kovan,arılık,kraliçe,bal,denetim,varroa,ilaçlama,besleme,petek,QR,çevrimdışı,arıcı
```
95 karakter. Addaki kelimeler ("kovan", "takip") Apple tarafından zaten aranır; yer gerekirse "kovan" ve "arıcı" çıkarılabilir.

## Açıklama (en çok 4000)
```
Arıcı Kovan Takip, arılığını sahada, internet olmadan kaydetmen için yapıldı. Kayıtların önce telefonuna yazılır; bağlantı geldiğinde kendiliğinden hesabına yedeklenir. Büyük düğmeler ve okunaklı yazılarla güneş altında, tek elle kullanılabilir.

ARILIKLAR
• Arılıklarını adıyla kaydet; istersen konumunu telefondan al ya da elle gir.
• Arılığın iklim bölgesini seç.
• Arılık özetinde kovan sayıları ve dikkat isteyen kovanlar bir bakışta.

KOVANLAR
• Kovanları tek tek ya da toplu ekle; numara önerisi ve işletme içinde benzersiz numara.
• Ara, duruma göre süz, birden çok kovanın durumunu tek seferde değiştir.
• Kovan detayında özet, hızlı işlemler ve kovanın bütün geçmişi tek zaman çizelgesinde.
• Kovanı başka arılığa taşı; taşıma kaydı geçmişte kalır.

KRALİÇE
• Kraliçenin yılı, renk işareti ve yaşı.
• Kraliçe ekleme ve değiştirme; kraliçe geçmişi.

DENETİM
• Tek kovan için hızlı denetim formu.
• Arılıkta kovandan kovana geçerek toplu denetim, sonunda oturum özeti.
• Notları sesle yazdır: ses kaydedilmez, yalnızca yazıya çevrilen metin saklanır.

İLAÇLAMA, BESLEME, BAL
• İlaçlama kaydı ve arınma süresi takibi.
• Besleme kayıtları.
• Bal sağımı kaydı; arınma süresi bitmemiş kovanda uyarı.

QR ETİKET
• Kovanların için QR etiket sayfası oluştur ve yazdır.
• Uygulamanın içindeki tarayıcıyla etiketi okut, kovanı hemen aç.

VERİLERİN SENİN
• Kayıtlarını Excel'de açılan CSV dosyası olarak dışa aktar.
• Hesabını ve bütün verini uygulamanın içinden sil.
• Reklam yok; verilerin reklam için kullanılmaz ya da satılmaz.

Giriş e-posta adresine gelen tek kullanımlık kodla yapılır; parola gerekmez.
```
1.607 karakter.

Notlar:
- Hava, takvim, hatırlatma, Pro: **yazılmadı** (henüz yok). Geldiklerinde ilgili bölüm eklenir.
- "Reklam yok" cümlesi `package.json`'da reklam SDK'sı olmamasına dayanır; reklam eklenirse cümle çıkar.
- Fiyat ve ücretsiz kovan sınırı cümlesi K1 kapanınca eklenir: ⟨BOŞLUK: K1⟩

## Diğer alanlar

| Alan | Taslak | Dayanak / not |
|---|---|---|
| Birincil kategori | Verimlilik (Productivity) | Kayıt tutma aracı. Seçenek: İş (Business). Karar Eymen'in |
| İkincil kategori | İş (Business) | – |
| Yaş derecesi | 4+ | Anketin bütün sorularına "Yok": şiddet, cinsellik, kumar, sınırsız web, kullanıcılar arası iletişim yok. İçerik geri bildirimi yalnızca geliştiriciye gider, başka kullanıcıya görünmez |
| Fiyat | ⟨BOŞLUK: K1⟩ | – |
| Telif hakkı | `2027 ⟨BOŞLUK: K2 şirket/kişi adı⟩` | – |
| Destek URL'si | ⟨BOŞLUK: K2⟩ | Zorunlu |
| Pazarlama URL'si | Boş bırakılabilir | İsteğe bağlı |
| Gizlilik politikası URL'si | ⟨BOŞLUK: K4, T6.4⟩ | Zorunlu |
| Uygulama içi satın alma | Yok | T6.1–T6.3 gelene kadar |
| Şifreleme (Export Compliance) | Yalnızca standart HTTPS; muaf | `app.config.ts`'e `ios.config.usesNonExemptEncryption: false` eklenirse her yüklemede soru sorulmaz. `app.config.ts` değişikliği `docs/SECURITY.md` §4'e göre önce sorulur; bu PR'da yapılmadı |
| Gizlilik bildirimi dosyası (Privacy Manifest) | Expo derlemesi üretir; derleme sonrası App Store Connect uyarısına bakılmalı | Cihaz/derleme gerektirir |
| iPad | Desteklenmiyor | `app.config.ts` → `supportsTablet: false`; iPad ekran görüntüsü gerekmez |

## İnceleme notu (App Review Information)

Giriş e-postaya gelen kodla yapıldığı için inceleyici bir hesaba ve koda ihtiyaç duyar. ⟨BOŞLUK: inceleme hesabı⟩ Seçenekler (karar Eymen'in, burada seçilmedi):
1. Ekibin okuyabildiği bir e-posta kutusu verilir; inceleme sırasında gelen kod inceleyiciye iletilir (yavaş, inceleyici beklemez).
2. Supabase'de inceleme hesabı için sabit kodlu bir test girişi tanımlanır (`supabase/config.toml` auth ayarı; `docs/SECURITY.md` §4'e göre önce sorulur).

Taslak not metni (hesap belli olunca doldurulur):
```
Giriş, e-posta adresine gelen 6 haneli tek kullanımlık kodla yapılır. İnceleme hesabı: ⟨e-posta⟩, kod: ⟨kod / alma yolu⟩.
Uygulama çevrimdışı çalışır; kayıtlar internet olduğunda kendiliğinden senkronlanır.
Konum izni yalnızca arılık eklerken, bir açıklama panelinden sonra ve uygulama açıkken istenir; konum elle de girilebilir ya da boş bırakılabilir.
Kamera yalnızca kovan etiketindeki QR kodu okumak için kullanılır. Mikrofon ve konuşma tanıma yalnızca notu sesle yazdırmak içindir; ses kaydedilmez.
Hesap silme: Ayarlar → Hesabı sil.
```
