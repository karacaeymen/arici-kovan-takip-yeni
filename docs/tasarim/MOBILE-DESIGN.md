# Kovan Takip · MOBILE-DESIGN.md

Tasarım kararlarının kalıcı kaydı. Arayüzle ilgili her işten önce okunur; karar değişince bu dosya güncellenir.

- Brif: `docs/tasarim/TASARIM_BRIFI.md`
- Prototip ve bütün değerler: `docs/tasarim/prototip.html` (değerler dosyanın başındaki `:root` bloğunda; tarayıcıda açılır)
- Durum: sürüm 0.1, Faruk onayladı (2026-11-24). Değerler `src/theme/*` dosyalarına, ortak bileşenler `src/components/ui/*`'a işlendi (T0.8).

## Tasarım v5 "Petek ve cam" (2026-12-23, Eymen)

v4'ün bal ve cam fikri sürdü; üstüne petek altıgenleri, buzlu cam kartlar, hap düğmeler ve küçük süs animasyonları geldi. Çizim: "Arıcı Kovan Takip yeni arayüz tasarımı" tasarım sayfası (Giriş, Bugün, Arılıklar, Kovanlar, Kovan detayı, Kraliçe, Ayarlar). Geçerli değerler `src/theme/*`'tadır.

| Konu | v5 kararı |
|---|---|
| Renkler | Bal `#F2A900` (basılı `#D99700`), geçişin açık ucu `#FFC840`, üstünde koyu yazı `#211B11`; açık bal tonu `rgba(242,169,0,.22)` (altıgen ikon zemini); koyu bal `#432C00` (plaka yazısı), kestane `#785923` (ikonlar). Zemin `#FFF8F3`, yazı `#211B11`, soluk yazı `#514533`, giriş kenarı `#847560`, uyarı turuncusu `#8F4700`. Petek gözü: yavru `#9C5B16`, boş `#E4D3BF` |
| Yazı | Başlık ve sayılar Nunito 900, gövde Nunito 400/700/800 (`@expo-google-fonts/nunito`). Fredoka 600 kaldırıldı (2026-12-23): paketteki dosyada ğ, Ğ, İ, ş, Ş yoktu, Android bu harfleri sistem yazı tipiyle çiziyordu. Schibsted Grotesk kaldırıldı. Ekran başlığı 32/38, bölüm 22/28, kart başlığı 21/26, gövde 17/24, düğme 18/24 (Nunito 800) |
| Zemin | `HoneycombBackdrop`: krem zeminde ince bal rengi petek deseni ve köşelerde yavaşça süzülen iki yumuşak bal lekesi. Sekme ekranları (`TabsHeader` → `screenLayout`), yığın ekranları (`StackHeader` → `stackProps`), giriş ve ilk açılış düzenleri bunu en alta koyar; ekranların kendi zemini saydamdır |
| Altıgen | `Hexagon` (sivri ucu yukarıda, `react-native-svg`): logo (bal geçişli, 96), kovan plakası ("No." ve numara; aktifte bal, diğerlerinde `#E4D3BF`), arılık ikonu, etkin sekme ikonu, kraliçe diskinin zemini |
| Cam | Kartlar ve satırlar yarı saydam beyaz (`rgba(255,255,255,.62)`), beyaz kenar, 28 köşe (satır 24); iOS'ta yumuşak bal gölgesi, Android'de gölge yok (yarı saydam zeminde kirli görünüyor). İkincil düğme, çip ve geri düğmesi de cam |
| Düğme | Hap biçimi (tam yuvarlak), 56 yükseklik. Ana düğme bal geçişli (`HoneyFill`), ince beyaz üst kenar ve bal gölgesi; kırmızı düğme cam zemin + kırmızı kenar. Yazı kutuları da hap |
| Sekme çubuğu | Yüzen cam hap, kenarlardan 16, yükseklik 74. Etkin sekmenin ikonu 38×42 bal altıgen içinde ve seçilince zıplar; adı koyu, diğerleri soluk |
| Hareket | Basılı halde %4 küçülme. Süs animasyonları: uçan arı (giriş, ana sayfa), süzülen logo ve kovan ikonları, sarkan bal damlası, sallanan kraliçe tacı, kartların aşağıdan kayarak gelmesi, etkin sekmenin zıplaması. Hepsi React Native `Animated` (yerel sürücü), yeni hareket kütüphanesi yok. Telefonda "hareketi azalt" açıksa hiçbiri oynamaz (`useReducedMotion`), öğeler son hâliyle çizilir |
| Risk | Süs animasyonları v4'teki "süs animasyonu yok" kuralını bilerek gevşetir (Eymen tasarımı onayladı); pil ve eski Android'de akıcılık cihazda bakılmalı. Tasarımdaki hava kartı, sayaç altıgenleri, bugünün görevleri, bal doluluğu, kovan gücü, kovan detayı (dönen arı, petek doluluğu) ve "Kovanlar" sekmesi henüz özelliği olmadığı için işlenmedi |

## Tasarım v4 "Bal, cam" (2026-12-09, Eymen)

v3'ün düzeni ve yazı tipi kaldı; yeşil bırakıldı, renkler tatlı bal tonlarına döndü ve iPhone'daki gibi cam (yarı saydam, bulanık) yüzeyler eklendi. Çizim: tasarım sayfasındaki "D · Bal, cam". Geçerli değerler `src/theme/*`'tadır.

| Konu | v4 kararı |
|---|---|
| Renkler | Bal sarısı `#F0B429` (birincil düğme, yüzen düğme, seçili çip), üstünde koyu kahve `#2A1D00`; açık bal `#FCE7B6` (etkin sekme), plaka `#FCE6AE` (üstünde `#5A3F00`); koyu bal `#6B4A00` (ikonlar). Zemin krem `#FCF7EE`, kart `#FFFFFF`, kenar `#EFE3CA`, giriş kenarı `#8A7A5C`, yazı `#2A2114`, soluk yazı `#6B5D45`. Uyarı turuncusu `#9A4300` |
| Cam | Üst başlık ve sekme çubuğu `GlassSurface`: iOS'ta ve web'de bulanıklık (`expo-blur`, yoğunluk 60) + yarı saydam krem/beyaz katman; Android'de bulanıklık zayıf ve pahalı olduğu için `#FFFCF5` %96 opak düz renk. Başlığın altında ince çizgi |
| Sekme çubuğu | Yüzen hap: kenarlardan 20, alttan güvenli alan + 8, yükseklik 68; beyaz ince kenar ve yumuşak bal gölgesi. Etkin sekme açık bal hap |
| Ana eylem | Sekme ekranlarında sağ altta, çubuğun üstünde yüzen bal düğme (`FloatingButton`, 56 yükseklik, tam yuvarlak). İçerik çubuğun ve düğmenin altında kalmasın diye liste altına boşluk bırakılır |
| Hareket | Değişmedi: basılı zemin ve %2 küçülme; süs amaçlı animasyon yok |
| Risk | Bal düğmenin kenarı açık zeminde zayıf: gölge ve beyaz kenarla ayrılır. Android'de cam görünümü yok, düz yüzey; iki platform bilerek farklı |

## Tasarım v3 "Zeytinlik" (2026-12-09, Eymen)

v2 hazır şablon gibi göründüğü için üç yön çizildi (saha defteri, güneşte okunur, zeytinlik); Eymen zeytinliği seçti. Geçerli değerler `src/theme/*`'tadır; v2 ve 0.1 tabloları kayıt içindir.

| Konu | v3 kararı |
|---|---|
| Renkler | Ana renk koyu zeytin `#33402F` (üstünde beyaz), basılı `#252F22`; açık zeytin `#E3E8D9` (etkin sekme, seçili zemin); zeytin grisi `#46553F` (ikonlar). Zemin `#F5F5EF`, kart `#FFFFFF`, kenar `#DCDDD2`, giriş kenarı `#7A8073`, yazı `#1E231C`, soluk yazı `#5B6356`. Bal yalnızca küçük vurguda: plaka ve logo `#F3E3BF`, üstünde `#5A3F00`. Uyarı turuncusu `#9A4300` |
| Yazı | Tek aile Schibsted Grotesk 400/600/700. Ekran başlığı 32/38 kalın (−0,6 aralık), bölüm başlığı 24/30, kart başlığı 20/26 yarı kalın, gövde 17/26, düğme 17/24 yarı kalın |
| Ölçü | Kontroller 56 dp; köşe 14 kontroller, 16 kart, 12 plaka; kartlarda gölge yok, 1 dp kenar |
| Arılık kartı | Solda 48 dp bal plaka (kovan sayısı gelene kadar kovan simgesi), ad, altında konum durumu. Konum yoksa kart değişmez; alt satır turuncu nokta ve yazıyla uyarır |
| Hareket | Basılı hal: basılı zemin ve %2 küçülme (`PRESS_SCALE`). Süs amaçlı animasyon yok |

## Tasarım v2 (2026-12-07, Eymen)

Google Stitch'te yeniden tasarlandı (7 ekran: giriş, kod, Ana Sayfa, Arılıklar, kovan listesi, kraliçe, Ayarlar; brif `TASARIM_BRIFI_v2.md`). Aşağıdaki "Tasarım sistemi (özet)" tablosu 0.1'in kaydıdır; geçerli değerler `src/theme/*` ve bu bölümdedir.

| Konu | v2 kararı |
|---|---|
| Renkler | Bal `#F2A900` (üstünde `#211B11`, 8,5:1), açık bal `#FFEEDA` (plaka, etkin sekme, logo), kestane `#785923` (ikonlar), zemin `#FFF8F3`, kart `#FFFFFF`, kenar `#D6C4AC`, giriş kenarı `#847560`. Durum: yeşil `#2E6B3E`, turuncu `#8F4700` (Stitch'in `#B85D00`'ı açık bal zeminde 4,5:1 için koyulaştırıldı), kırmızı `#BA1A1A`, mavi `#00668A` |
| Yazı | Başlıklar PT Serif 700 (Stitch "PT Serif Caption" istedi; kalın kesimi olmadığı için aynı ailenin kalın serifi), gövde ve etiketler PT Sans 400/700. Ekran başlığı 28/36, bölüm başlığı 24/32, kart başlığı 22/28, gövde 17/26, düğme 17/24 |
| Ölçü | Kontroller 56 dp, 2 dp kenar; köşe 16 kontroller, 24 kart; kartlarda çok hafif gölge |
| Düzen | Giriş ekranları: üstte logo, ortada beyaz kart. Listeler: ayrı kartlar (grup kutusu yok). Ayarlar satırları ayrı kartlar; senkron sorunu turuncu kenarlı. Kovan kartı: açık bal "plaka" içinde numara, her durumda yazılı durum etiketi. Kraliçe: 88 dp disk, ikonlu bilgi satırları. Durum çipleri iki sütunlu ızgara. Tehlikeli düğme beyaz zeminli kırmızı çerçeveli. Yığın ekranlarında 56 dp kenarlıklı geri düğmesi |
| Bilerek uyulmayanlar | "Arılık ekle" gibi ana eylemler başparmak için altta kaldı (Stitch üstte koymuştu). Kraliçe renkleri uluslararası standartta kaldı (Stitch mavi için marka mavisini kullanmıştı). Ana Sayfa'daki özet kartları, hava ve görevler henüz veri olmadığı için yapılmadı; kovan kartındaki kraliçe satırı listeye kraliçe verisi eklenince gelecek. Takvim sekmesi ekranı olmadığı için eklenmedi |

## Uygulama okuması

Türk arıcılar için çevrimdışı saha aracı. Kullanıcı orta yaş ve üstü; güneşte, çoğu zaman tek elle kullanıyor. Dil sıcak ama ciddi ("saha ekipmanı"). Expo / React Native.

- Platform: iOS ve Android birinci sınıf, web yok
- Duruş: tek marka görünümü (iki platformda aynı bileşenler, gezinme çubukları navigator'a ait)
- Marka ifadesi 5/10 · Hareket 2/10 · Yoğunluk 3/10
- İmza öğe: kovan plakası (numara etiketi). Ekran başına başka gösterişli öğe yok.
- Yalnızca açık tema (brif gereği). Renkler anlamsal adlarla tanımlı; koyu tema sonradan aynı adlarla eklenebilir.

## Gezinme okuması

```
platforms: iOS + Android birinci sınıf, web yok
tabs (4): Ana Sayfa · Arılıklar · Takvim · Ayarlar
app/
  (auth)/phone, code                      tam ekran grup, oturuma göre değişir
  (onboarding)/business, apiary, notify   3 adım, her biri gerçek bir girdi alır
  (tabs)/
    index       Ana Sayfa   -> push weather, task/[id]
    apiaries    Arılıklar   -> push apiary/[id] -> hive/[id] -> queen/[id]
    calendar    Takvim      -> push task/[id]
    settings    Ayarlar     -> push settings/sync, notifications, subscription, legal, delete-account
  inspection/[hiveId]                     tam ekran modal, "Vazgeç" her zaman görünür
  inspection-session/[apiaryId]           tam ekran akış (toplu denetim) -> summary
  record/[type]/[hiveId]                  modal: ilaçlama, besleme, sağım, taşıma
  apiary/new, hive/new                    modal
  scan                                    tam ekran modal (kamera), "Kapat" görünür
entry points: scan <- "QR okut" (sekme ana ekranlarının alt eylem çubuğu)
              inspection <- "Denetle" (kovan detayı), "Denetim başlat" (Ana Sayfa)
sheets: kayıt-ekle (kovan detayı), durum-süzgeci (kovan listesi)
deep links: /hive/:id (QR etiketi), /apiary/:id, /task/:id
android back: varsayılan; denetim formu ve toplu denetim kaydedilmemiş veride çıkış onayı sorar
max taps to any core screen: 2
```

Düzen kalıbı: üstte ad, ortada içerik, altta sabit eylem çubuğu (en çok iki düğme, toplu denetimde üç). Sekme ana ekranlarında eylem çubuğunun ikinci düğmesi her zaman "QR okut".

## Tasarım sistemi (özet)

| Konu | Karar |
|---|---|
| Birincil renk | Bal sarısı `#F7B618`, üstünde mürekkep `#1F1709` (9,8:1), 1,5 px `#9A6A00` kenarlık |
| İkincil vurgu | Kestane `#5E3A12`: metin düğmesi, geri, onay kutusu, ilerleme |
| Zemin | `#FBF7EE` ekran, `#FFFFFF` yüzey, `#F2EBDD` basılı zemin |
| Durum renkleri | Yeşil `#1B6E3A`, turuncu `#A14B00`, kırmızı `#B3261E`, mavi `#1B5E9E`; hepsi ikon ve metinle |
| Kraliçe | Beyaz, sarı `#FFDD00`, kırmızı `#E0281E`, yeşil `#17803C`, mavi `#1F6FD0`; disk 2 px mürekkep kenarlı, içinde doğum yılı |
| Yazı tipi | IBM Plex Sans 400 / 600 / 700 (`@expo-google-fonts/ibm-plex-sans`) |
| Yazı ölçeği | 28/34 başlık · 22/28 alt başlık · 18/26 gövde · 16/22 yardımcı · 15/20 etiket · 18/24 düğme |
| Boşluk | 4, 8, 12, 16, 20, 24, 32, 40. Ekran kenarı 20. |
| Köşe | 8 küçük · 12 bütün kontroller · 16 kart ve alt sayfa · tam yuvarlak yalnızca disk, anahtar, sekme hapı |
| Dokunma | En az 56 × 56; düğme ve giriş 60; sekme çubuğu 68 |
| Gölge | Kartlarda yok. Yalnızca alt sayfa ve kayıt bildirimi. |
| İkon | Material Community Icons, çizgi biçimi, her ikonun yanında yazı |
| Hareket | Sistem geçişleri ve basılı hal (basılı zemin + %2 küçülme, `PRESS_SCALE`). Süs amaçlı animasyon yok. |

## Risk kaydı

1. **Bal sarısı düğme, koyu yazı.** Kazanç: yüksek kontrast, arı kimliği. Bedel: açık zeminde sınır zayıf, koyu bal kenarlık zorunlu; uyarı rengi turuncuya kaydı.
2. **IBM Plex Sans (sistem yazı tipi yerine).** Kazanç: 1/l/I ayrışır, sıfır düz, iki platformda aynı. Bedel: üç yazı dosyası. Atkinson Hyperlegible Next denendi; sıfırı çizgili olduğu için elendi.
3. **Kovan plakası.** Kazanç: numara hemen bulunur. Bedel: satır 84 px, ekrana 4-5 kovan sığar.
4. **56-60 px kontroller, 18 px gövde.** Kazanç: gözlüksüz ve eldivenle kullanım. Bedel: denetim formu iki ekran boyu.

## Brifle ve kurallarla çakışmalar

- **Ayarlar sekmesi:** mobile-taste "ayarlar sekme olmaz" der. Brif gizli menü istemiyor ve senkron durumu Ayarlar'da; sekme olarak kaldı. Alternatif: üç sekme + Ana Sayfa başlığında Ayarlar düğmesi.
- **Bildirim izni ilk kurulumda:** kural ilk değer anından sonra sormayı önerir. Brif gereği kurulumda; ama açıklama ekranı var ve sistem penceresi yalnızca "İzin ver"e basınca açılır.
- **Sorumluluk reddi onayı:** ilk kurulum 1. adıma kondu. Yeri kullanıcıyla netleşecek.
- **Uygulama adı:** prototipte geçici olarak "Kovan Takip".

## Kapsam

Yapılan (0.1): tasarım değerleri, 13 ortak bileşen (durumlarıyla), giriş, ilk kurulum, Ana Sayfa, arılık listesi ve detayı, kovan detayı, kayıt ekle alt sayfası, denetim formu, toplu denetim ve oturum özeti, Ayarlar, senkron durumu.

Sıradaki: Takvim ve görev detayı, hava ekranı, ilaçlama / besleme / sağım formları, kraliçe ekranı, kovan ekle (tekli, toplu), kovan taşıma, QR tarayıcı ve etiket, bildirim ayarları, abonelik, hesap silme. Eldiven kullanımı için ek uyarlama kullanıcı isteğiyle ertelendi.

Cihazda doğrulanmayanlar: klavye açıkken düğme konumu, 1,3 kat yazı büyütmede sekme çubuğu, Android alt çubuk boşlukları, güneş altında gerçek okunurluk.
