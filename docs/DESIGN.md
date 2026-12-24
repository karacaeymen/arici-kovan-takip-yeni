# Tasarım kuralları (v5 "Petek ve cam")

Yeni bir ekran ya da bileşen yazarken uyulacak kuralların kısa listesi. Bu dosya kural koyar, değer saklamaz:

- **Değerlerin tek kaynağı `src/theme/*`'tır** (`colors.ts`, `typography.ts`, `radius.ts`, `spacing.ts`). Aşağıdaki sayılar okumayı kolaylaştırmak için oradan alındı; çelişki olursa tema dosyası doğrudur.
- **Kararların kaydı `docs/tasarim/MOBILE-DESIGN.md`'dir** (v5 tablosu ve önceki sürümler). Bir karar değişirse önce orası, sonra tema, sonra bu dosya güncellenir.
- Çizim: "Arıcı Kovan Takip yeni arayüz tasarımı" tasarım sayfası (Giriş, Bugün, Arılıklar, Kovanlar, Kovan detayı, Kraliçe, Ayarlar). Repoda yok; `MOBILE-DESIGN.md` adını verir.
- `CLAUDE.md` → "Tasarım skill'leri" kuralları (tema değişmez, yeni paket yok, saha önce gelir) bu dosyadan önce gelir.

## 1. Genel duruş

- Yalnızca açık tema. Renkler anlamsal adlıdır (`colors.primary`, `colors.textMuted`…); koyu tema sonradan aynı adlarla eklenebilir.
- iOS ve Android aynı bileşenleri kullanır; bilinçli farklar aşağıda (cam, gölge) yazılıdır.
- Saha önce gelir: dokunma alanı en az `MIN_TOUCH_SIZE` (56), düğme ve giriş `CONTROL_HEIGHT` (56), gövde yazısı en az 17.
- Durum renkleri (yeşil, turuncu, kırmızı, mavi) hiçbir zaman tek başına anlam taşımaz; her zaman ikon ve metinle birlikte.

## 2. Renk

Bileşende renk kodu yazılmaz; her zaman `colors.<ad>` kullanılır.

| Rol | Tema adı | Değer |
|---|---|---|
| Bal (ana düğme, yüzen düğme, seçili çip) | `primary` / basılı `primaryPressed` | `#F2A900` / `#D99700` |
| Bal geçişinin açık ucu | `honeyLight` | `#FFC840` |
| Bal üstündeki yazı | `onPrimary` | `#211B11` |
| Açık bal tonu (altıgen ikon zemini, ilerleme izi) | `honeyTint` | `rgba(242,169,0,.22)` |
| Koyu bal (plaka yazısı) | `onHoneySoft` | `#432C00` |
| Kestane (ikonlar, metin düğmesi, geri) | `secondary` | `#785923` |
| Zemin | `background` | `#FFF8F3` |
| Yazı / soluk yazı | `text` / `textMuted` | `#211B11` / `#514533` |
| Giriş kutusu kenarı | `borderStrong` | `#847560` |
| Uyarı turuncusu | `warning` | `#8F4700` |
| Petek gözü: yavru / boş | `broodCell` / `emptyCell` | `#9C5B16` / `#E4D3BF` |
| Buzlu cam kart | `glassCard` | `rgba(255,255,255,.62)` |

Kraliçe renkleri (`queenWhite`, `queenYellow`, `queenRed`, `queenGreen`, `queenBlue`) uluslararası standarda bağlıdır ve tasarım tonuna göre değiştirilmez: arıcı diskteki rengi boya kalemiyle karşılaştırır.

## 3. Yazı

- Tek aile: **Nunito** (`@expo-google-fonts/nunito`). Başlıklar ve sayılar Nunito 900 (`fonts.display`), gövde 400/700/800.
- Fredoka kullanılmaz: paketteki dosyada ğ, Ğ, İ, ş, Ş yoktu ve Android bu harfleri sistem yazı tipiyle çiziyordu (2026-12-23 cihaz testi). Yeni bir yazı tipi önerilirse önce Türkçe harflerin hepsi denenmeli.
- Kalınlık `fontWeight` ile değil, yazı tipi dosyasıyla verilir (`fonts.bold` gibi); Android'de ikisi birlikte yanlış dosya seçebilir.
- Ölçek `typography.*`'tan: ekran başlığı `title` 32/38, bölüm `heading` 22/28, kart başlığı `subtitle` 21/26, gövde `body` 17/24, düğme `button` 18/24, sayılar `number` (sabit genişlikli rakam).

## 4. Petek ve altıgen

- **Zemin:** `HoneycombBackdrop` (krem zeminde ince bal petek deseni + köşelerde yavaşça süzülen iki bal lekesi). Sekme ekranları (`TabsHeader`), yığın ekranları (`StackHeader`), giriş ve ilk açılış düzenleri bunu en alta koyar. **Ekranların kendi zemini saydamdır**; yeni ekrana düz renk zemin verme.
- **Altıgen:** `Hexagon` bileşeni (`react-native-svg`, sivri ucu yukarıda). Kullanıldığı yerler: logo (bal geçişli), kovan plakası ("No." ve numara; aktif kovanda bal, diğerlerinde `emptyCell`), arılık ikonu, etkin sekme ikonu, kraliçe diskinin zemini. Yeni altıgen çizmek yerine bu bileşeni kullan.
- **Bal dolgu:** `HoneyFill` (yukarıdan aşağı açık baldan koyu bala geçiş); bal düğmelerin ve seçili çiplerin arkasında.

## 5. Cam yüzeyler

- **Kart ve satır:** `Card` / `ListItem`. Yarı saydam beyaz (`glassCard`), beyaz kenar, köşe `radius.xl` (28; satır `radius.lg` 24).
- **Gölge:** iOS'ta `shadows.card` (yumuşak bal gölgesi). **Android'de gölge yok** (`elevation: 0`): yarı saydam zeminde kirli görünüyor, derinliği beyaz kenar verir. Bu bilinçli bir platform farkıdır.
- **Üst başlık ve sekme çubuğu:** `GlassSurface`. iOS'ta ve web'de `expo-blur` bulanıklığı + yarı saydam katman; Android'de bulanıklık yerine neredeyse opak düz renk (`glassSolid`).
- İkincil düğme, çip ve geri düğmesi de cam (`glassButton`).

## 6. Düğme ve kontroller

- Hap biçimi (`radius.full`), 56 yükseklik. Yazı kutuları da hap.
- Ana düğme: `HoneyFill` geçişli, ince beyaz üst kenar (`honeyEdge`), iOS'ta `shadows.honey`.
- Tehlikeli düğme: cam zemin + kırmızı kenar (`dangerEdge`).
- Basılı hal: `PRESS_SCALE` (0.96, yani %4 küçülme). Web'deki gibi hover yoktur; geri bildirim `Pressable`'ın basılı durumundadır.

## 7. Sekme çubuğu ve yerleşim

- Yüzen cam hap: kenarlardan 16, yükseklik `TAB_BAR_HEIGHT` (74). Etkin sekmenin ikonu 38×42 bal altıgen içinde ve seçilince zıplar; adı koyu, diğerleri soluk.
- Sekme ekranları üstte başlık yüksekliği (`HeaderHeightContext`) kadar, altta güvenli alan + `TAB_BAR_CLEARANCE` kadar boşluk bırakır; yoksa listenin son öğesi çubuğun altında kalır.
- Boşluk ölçeği `spacing.*`: 4, 8, 12, 16, 20, 24, 32, 40; ekran kenarı `spacing.screen` (20).

## 8. Hareket

Bütün animasyonlar React Native `Animated` ile, yerel sürücüyle (`useNativeDriver: true`) yazılır. Reanimated, Motion ya da başka bir hareket kütüphanesi eklenmez.

Hazır parçalar `src/components/ui/Motion/` ve `Bee/` altındadır; yenisini yazmadan önce bunlara bak:

| Parça | Ne yapar | Süre (koddan) |
|---|---|---|
| `Enter` | Öğe ilk çizimde aşağıdan kayarak belirir (bir kez) | 320 ms |
| `Pop` | Etkin sekmenin zıplaması | 160 ms + yay |
| `Bob` | Logo ve ikonların süzülmesi | 3 sn döngü |
| `Wobble` | Kraliçe tacının sallanması | 2,6 sn döngü |
| `Pulse` | Canlı durum noktası ("her şey güncel"); yanında her zaman yazı. Henüz bir ekranda kullanılmıyor | 1,8 sn döngü |
| `Spin` | Yavaş dönme (hava kartındaki güneş, kovanın çevresinde dönen arı için). Henüz bir ekranda kullanılmıyor | 18 sn döngü |
| `FlyingBee` / `Bee` | Uçan arı (giriş, Ana Sayfa) ve kanat çırpışı | 9 sn / 120 ms |
| `HoneyDrip` | Logodan sarkan bal damlası | 3 sn döngü |

Kurallar:
- **"Hareketi azalt" açıksa hiçbir animasyon oynamaz** (`useReducedMotion`); öğeler son hâliyle çizilir. Her yeni animasyon bu kancayı kullanır ve bunu gösteren bir testi olur.
- İşlevsel geçişler kısa tutulur. `CLAUDE.md` "≤ 250 ms" der; v5'in `Enter` (320 ms) ve süs döngüleri bu sınırın dışındadır ve bu Eymen'in onayıyla bilerek gevşetilmiştir (`MOBILE-DESIGN.md` v5 → Risk). Yeni bir süs animasyonu eklemeden önce sor.
- Pil ve eski Android'de akıcılık henüz cihazda ölçülmedi.

## 9. Ekran düzeni

- Üstte başlık, ortada içerik, altta eylem. Ana eylemler başparmak için altta durur (üstte değil).
- Sekme ekranlarında sağ altta yüzen bal düğme (`FloatingButton`), çubuğun üstünde.
- İkonlar Material Community Icons (`@expo/vector-icons`); ikonun yanında yazı olur.
- Metinler `src/i18n/tr.json`'dan gelir.
- İmza öğe kovan plakasıdır; ekran başına başka gösterişli öğe eklenmez.

## 10. Belirsiz olanlar

- Tasarımdaki hava kartı, sayaç altıgenleri, bugünün görevleri, bal doluluğu, kovan gücü, kovan detayındaki dönen arı ve petek doluluğu henüz çizildiği hâliyle koda girmedi; ölçüleri `src/theme/*`'ta yok. Bu öğeler yazılırken değerler çizimden alınıp önce `MOBILE-DESIGN.md`'ye, sonra temaya eklenmeli.
- Web önizlemesi tasarımı tam göstermez (bulanıklık ve gölge farklı, Android davranışı yok); son görsel karar cihazda verilir.
