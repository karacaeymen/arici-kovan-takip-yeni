# Arıcı Kovan Takip — Yeni Arayüz Tasarımı Brifi (v2)

> Bu belge, uygulamanın arayüzünü **yeniden tasarlayacak** kişi ya da yapay zekâ ajanı için yazıldı. Ajan kodu görmüyor; ihtiyaç duyduğu her şey burada. Tasarım bittiğinde çıktı bir geliştiriciye (Claude) verilecek ve React Native koduna aktarılacak. Bu yüzden **Bölüm 9'daki teslim biçimine** uyulması çok önemli.
>
> **Önce Bölüm 0'ı oku:** Uygulama sahibinin bu tasarımdan ne istediği orada yazıyor. Bölüm 0 ile belgenin geri kalanı çelişirse, Bölüm 2'deki **zorunlu kurallar** dışında her konuda Bölüm 0 geçerlidir.

---

## 0. Uygulama sahibinin istekleri (Eymen dolduracak)

> Aşağıdaki başlıkları kendi cümlelerinle doldur. Bilmediğin ya da fark etmediğin yerleri boş bırakabilirsin; ajan o konuda kendisi karar verir.

- **Genel his / tarz:** (ör. "modern ve sade", "doğal, toprak tonları", "canlı ve enerjik", "premium", "Apple gibi temiz")
- **Beğendiğim uygulamalar / örnekler:** (uygulama adları ya da ekran görüntüleri)
- **Renkler:** (sevdiğin / istemediğin renkler; mevcut bal sarısı kalsın mı?)
- **Yazı tipi:** (bir tercihin var mı?)
- **Mevcut tasarımda sevmediklerim:**
- **Mevcut tasarımda korunmasını istediklerim:**
- **Koyu tema (dark mode) istiyor muyum?** (evet / hayır / sonra)
- **Logo / uygulama ikonu da tasarlansın mı?** (evet / hayır)
- **Diğer notlar:**

---

## 1. Uygulama nedir, kim kullanır?

Türk arıcılar için **internetsiz de çalışan** kovan takip uygulaması (iOS + Android telefon). Arıcı sahada:

- arılıklarını ve kovanlarını kaydeder,
- kovanlardaki kraliçeleri takip eder,
- (ileride) kovan denetimi, ilaçlama, besleme, bal sağımı kayıtları tutar,
- (ileride) bölgesine ve mevsime göre hazırlanan **görev takvimini** ve hava uyarılarını görür.

Kayıtlar önce telefona yazılır, internet gelince kendiliğinden sunucuya gönderilir. Kullanıcı "kaydedildi" hissini internete bağlı olmadan almalı.

**Kullanım koşulları ve tasarıma etkisi:**

| Koşul | Tasarıma etkisi |
|---|---|
| Arıcı arılıkta, eldiven ve arı maskesiyle | Büyük dokunma alanları, ince hareketlere (kaydırarak silme vb.) dayanmayan etkileşim |
| Güneş altında | Yüksek kontrast, açık zemin; açık gri üstüne açık gri metin yok |
| Çoğu zaman tek elle | Ana eylemler ekranın alt yarısında |
| İnternet çoğu zaman yok | Senkron (gönderim) durumu görünür ama rahatsız etmeyen bir şeritle |
| Kullanıcıların çoğu orta yaş ve üstü | Büyük yazı, sade dil, ikon + yazı birlikte, gizli menü yok |
| Dil Türkçe | Türkçe karakter destekli yazı tipi; uzun kelimeler için düğmeler iki satıra düşebilmeli |

---

## 2. Zorunlu kurallar (Bölüm 0 bunları değiştiremez)

Bunlar ya kullanıcı güvenliği/erişilebilirlik ya da kodun teknik sınırları yüzünden şart:

1. **Ekran genişliği 390 px.** 1 px = uygulamada 1 dp. Her ekran 390 px genişlikte bir telefon çerçevesi içinde çizilsin.
2. **Dokunma alanı en az 56×56 px.** Düğme ve yazı kutusu yüksekliği en az 56 px.
3. **Yazı boyutu:** gövde metni en az 17 px, yardımcı metin en az 15 px.
4. **Kontrast:** normal metin en az 4.5:1, büyük metin ve dokunulabilir öğe kenarları en az 3:1 (WCAG AA).
5. **Renk tek başına anlam taşımaz:** uyarı/hata/başarı durumlarında ikon ve metin de olsun.
6. **Yazı tipi:** Google Fonts'ta bulunan, ücretsiz, Türkçe karakterleri (ç, ğ, ı, İ, ö, ş, ü) destekleyen bir yazı tipi. En fazla 3 kalınlık.
7. **İkonlar:** yalnızca **Material Community Icons** setinden (https://pictogrammers.com/library/mdi/). Her ikonun adını yaz (ör. `beehive-outline`). Sette olmayan özel bir ikon gerekiyorsa SVG olarak ver.
8. **Kodda yapılamayan web efektleri yok:** hover durumu, arka plan bulanıklığı (`backdrop-filter`), karışık CSS animasyonları, gradyanlı metin, `position: sticky` hileleri. Bunların yerine **basılı (pressed)** durumu tasarla. Düz renk gradyan arka plan ve basit gölge kullanılabilir.
9. **Kraliçe işaret renkleri sabittir** (uluslararası standart, doğum yılının son hanesine göre): 1/6 beyaz, 2/7 sarı, 3/8 kırmızı, 4/9 yeşil, 5/0 mavi. Kraliçe rozetinde bu beş renk kullanılır, değiştirilemez.
10. **Gezinme yapısı aynı kalır** (Bölüm 3). Ekranların görünümü tamamen değişebilir ama hangi ekranın nereden açıldığı değişmez. Yapıya bir öneri getirmek istersen ayrı bir "öneri" notu olarak yaz.
11. **Metinler Türkçe** ve Bölüm 5'teki gerçek metinler kullanılsın (lorem ipsum yok). Daha iyi bir metin önerirsen ekranda kullan ve teslimde listele.

---

## 3. Uygulamanın yapısı (gezinme)

```
Giriş (e-posta + 6 haneli kod)
  └─ İlk kurulum: işletme adı → ilk arılık → bildirim izni
       └─ Alt sekmeler (sekme çubuğu):
            ├─ Ana Sayfa
            ├─ Arılıklar  → Arılık detayı → Kovanlar listesi → Kraliçe ekranı
            │                  ├─ Arılık ekle / düzenle (konum + iklim bölgesi)
            │                  └─ Kovan ekle (tekli) / Toplu kovan ekle
            └─ Ayarlar    → Senkron durumu
       + Sekme ekranlarının üstünde, gerektiğinde görünen senkron şeridi
```

İleride eklenecek sekme: **Takvim** (Ana Sayfa ile Ayarlar arasına). Sekme çubuğunu 4 sekmeye göre tasarla, Takvim sekmesini "yakında" olarak değil normal göster.

---

## 4. Öncelik

1. **Tasarım değerleri** (renk, yazı, boşluk, köşe, gölge) ve **ortak bileşenler** (Bölüm 6) — kod önce bunlarla kurulur.
2. **Şu an uygulamada çalışan ekranlar** (Bölüm 5.1–5.7) — hemen koda dökülecek.
3. **İleride gelecek ekranlar** (Bölüm 5.8) — zaman kalırsa; tasarım dilinin tutarlı olduğunu göstermek için en azından Denetim formu ve Kovan detayı.

---

## 5. Ekranlar

Her ekran için: içerik, alanlar, durumlar (boş / yükleniyor / hata) ve ekrandaki gerçek metinler. Ekran kimlikleri (ör. `S01`) teslimde ekranları etiketlemek için kullanılacak.

### 5.1 Giriş

**S01 — E-postayla giriş**
- Başlık: "E-postayla giriş"
- Açıklama: "E-posta adresine 6 haneli bir giriş kodu göndereceğiz."
- Yazı kutusu: etiket "E-posta adresi", ipucu "ornek@eposta.com"
- Birincil düğme: "Kod gönder" (kutu boşken devre dışı; basınca yükleniyor hali)
- Hata durumları (kutunun altında, ikonlu): "Geçerli bir e-posta adresi yaz (ör. ornek@eposta.com).", "Çok sık deneme yapıldı. Biraz bekleyip tekrar dene.", "İnternet bağlantısı yok. Bağlanınca tekrar dene."
- İsteğe bağlı: uygulama logosu/adı ekranın üst kısmında. Altta küçük bir satır: "Devam ederek Aydınlatma Metni'ni ve Kullanım Koşulları'nı okudum." (iki bağlantı)

**S02 — Kodu gir**
- Başlık: "Kodu gir"
- Açıklama: "ali@ornek.com adresine gönderilen 6 haneli kodu yaz."
- Küçük not: "E-posta gelmediyse gereksiz (spam) klasörüne de bak."
- 6 haneli kod girişi (hane hane 6 kutu)
- Birincil düğme: "Doğrula"
- "Kodu tekrar gönder" — geri sayım sürerken devre dışı ve "42 sn sonra tekrar gönderebilirsin" yazar
- Metin düğmesi: "E-posta adresini değiştir"
- Durumlar: yanlış kod ("Kod yanlış ya da süresi dolmuş. Tekrar dene ya da yeni kod iste."), doğrulanıyor, "Yeni kod gönderildi." (başarı notu)

### 5.2 İlk kurulum (3 adım, üstte "Adım 1 / 3" ilerleme göstergesi)

**S03 — İşletmenin adı**: başlık "İşletmenin adı", açıklama "Kayıtların bu ad altında tutulur. Sonradan değiştirebilirsin.", kutu "İşletme adı" (ipucu "Ör. Karaca Arıcılık"), düğme "Devam". Hata: "Bir ad yaz."

**S04 — İlk arılığın**: başlık "İlk arılığın", açıklama "Kovanlarının bulunduğu yere bir ad ver. Konumu ve bölgeyi sonra ekleyebilirsin.", kutu "Arılık adı" (ipucu "Ör. Yayla Arılığı"), düğme "Devam".

**S05 — Bildirimlere izin ver**: başlık, açıklama "Yapılacak işleri (varroa kontrolü, besleme) ve don, fırtına gibi hava uyarılarını zamanında haber verelim.", birincil "İzin ver", ikincil "Şimdi değil", küçük not "İzni daha sonra telefonun ayarlarından da verebilirsin." Bir illüstrasyon/ikon kullanılabilir.

### 5.3 Ana Sayfa

**S06 — Ana Sayfa**: Şu an içi boş (yalnızca uygulama adı). Takvim ve hava gelene kadar gösterilecek **geçici ama şık** bir ana sayfa tasarla: karşılama ("Günaydın, Karaca Arıcılık"), özet kartları (arılık sayısı, kovan sayısı, aktif kovan), hızlı eylemler ("Arılık ekle", "Kovanları gör"). Ayrıca ileride gelecek hâlini de çiz: bugünün görevleri (ör. "Varroa kontrolü yap", "Bahar beslemesi", gecikmiş "Kovanları kışa hazırla"), hava kartı (18 °C, rüzgâr 12 km/s, "Denetim için uygun").

### 5.4 Arılıklar

**S07 — Arılık listesi**
- Üstte "3 arılık" sayısı, "Arılık ekle" düğmesi
- Her arılık kartı: ad, kovan sayısı, konum durumu ("Konum kayıtlı" ya da uyarı tonuyla "Konum yok: hava uyarısı gelmez")
- Boş durum: "Henüz arılığın yok" / "Önce bir arılık ekle, sonra kovanlarını içine yerleştir." + "Arılık ekle"

**S08 — Yeni arılık / Arılığı düzenle** (aynı form)
- "Arılık adı" (ipucu "Ör. Yayla Arılığı")
- **Konum alanı**: konum yoksa "Konum yok: hava uyarısı gelmez" + iki düğme "Telefondan al" / "Elle gir"; konum varsa koordinat ("39,9334, 32,8597"), "Konum telefondan alındı", "Yeniden al", "Konumu kaldır". Yükleniyor: "Konum alınıyor…"
- **Elle konum**: "Enlem" (ör. 39,9334) ve "Boylam" (ör. 32,8597) kutuları + yardım metni "Haritada arılığına uzun basınca çıkan iki sayıyı yazabilirsin: önce enlem, sonra boylam."
- **İklim bölgesi**: seçim alanı ("Seçilmedi"), ipucu "Takvimdeki işler bölgene göre ayarlanır." Dokununca alt sayfa (bottom sheet) açılır: "İklim bölgesi seç", seçenek listesi (ör. "Karadeniz kıyı", "İç Anadolu", "Ege kıyı", "Doğu Anadolu yayla") + "Seçme"
- "Notlar" (çok satırlı, "İsteğe bağlı", ipucu "Ör. Kuzey yamacı, su kaynağına yakın")
- Altta sabit düğme: "Arılığı kaydet" / "Değişiklikleri kaydet"

**S09 — Konum izni açıklama paneli** (alt sayfa; "Telefondan al"a ilk basışta açılır)
- Başlık "Arılığın konumu"
- Üç kısa madde (her biri ikonlu): "Konum, arılığının bölgesindeki hava durumunu ve don, fırtına gibi uyarıları göstermek için kullanılır." / "Konum yalnızca sen istediğinde bir kez alınır; arka planda izlenmez." / "Konum arılık kaydınla birlikte hesabında saklanır. İstediğin zaman silebilir ya da değiştirebilirsin."
- Birincil "Konumumu kullan", ikincil "Elle gireceğim"
- İzin daha önce reddedildiyse: "Konum izni daha önce kapatılmış. İzni telefonun ayarlarından açabilirsin." + "Ayarlardan izin ver"

**S10 — Arılık detayı**
- Başlık: arılık adı, sağda "Düzenle"
- Bilgi satırları: Konum, İklim bölgesi, Notlar
- "Kovanlar" bölümü: "24 kovan", "Kovanları gör", "Kovan ekle", "Toplu ekle"
- Boş durum: "Henüz kovan yok" / "Kovanları tek tek ya da numara aralığıyla toplu ekleyebilirsin."
- Bulunamadı durumu: "Arılık bulunamadı" / "Silinmiş ya da başka bir telefondan kaldırılmış olabilir."

### 5.5 Kovanlar

**S11 — Kovan listesi** (bir arılığın kovanları)
- Arama kutusu: "Kovan ara", ipucu "Numara ya da ad"
- Durum filtresi çipleri: "Tümü (24)", "Aktif (20)", "Öldü (2)", "Satıldı (1)", "Birleştirildi (1)"
- **Kovan kartı**: büyük numara ("No. 7"; mevcut tasarımda numara bir "kovan plakası" gibi gösteriliyor — korunabilir ya da yenilenebilir), isteğe bağlı ad ("Kraliçe Ana"), durum etiketi, kraliçe rozeti (renkli disk + "Mavi işaretli, 2025 doğumlu"). Karta dokununca kraliçe ekranı açılır; basılı tutunca seçim moduna geçer.
- **Seçim modu**: kartlarda onay kutusu, üstte "3 kovan seçildi", "Tümünü seç", "Vazgeç"; altta eylem çubuğu "Durumu değiştir" → alt sayfa "Seçilen kovanların durumu" (Aktif / Öldü / Satıldı / Birleştirildi)
- Boş durumlar: "Henüz kovan yok" ve "Eşleşen kovan yok" / "Aramayı ya da durum filtresini değiştir."

**S12 — Yeni kovan**: "Yayla Arılığı arılığına eklenecek", "Kovan numarası" (ipucu "İşletmende her kovanın numarası farklıdır."), "Kovan adı" (isteğe bağlı, "Ör. Ana kovan"), "Notlar", düğme "Kovanı kaydet". Hata: "Bu numara işletmende başka bir kovanda kullanılıyor."

**S13 — Toplu kovan ekle**: açıklama "Yayla Arılığı arılığına numara aralığıyla kovan ekle. Ad ve notları sonra tek tek yazabilirsin.", "İlk numara" ve "Son numara" (sayaç ya da sayı kutusu), özet "24 kovan eklenecek: 1–24", ipucu "Tek seferde en fazla 100 kovan.", düğme "24 kovanı ekle". Hata: "Bu numaralar işletmende kullanılıyor: 3, 7, 12"

### 5.6 Kraliçe

**S14 — Kraliçe ekranı** (başlık "No. 7 kraliçesi")
- "Şu anki kraliçe" kartı: büyük kraliçe diski (işaret rengi, içinde doğum yılı), "2025 doğumlu · Mavi", "1 yaşında", "İşaretli", "Satın alındı", "Verildiği gün: 12.05.2025", not
- Eylemler: "Kraliçe değiştir", "Kraliçe yok" (→ alt sayfa "Kraliçeye ne oldu?": Değiştirildi / Öldü / Oğul verdi / Bilinmiyor)
- Boş durum: "Kayıtlı kraliçe yok" / "Kovana kraliçe verdiysen ya da kovandaki kraliçeyi biliyorsan ekle." + "Kraliçe ekle"
- "Önceki kraliçeler" listesi: her satırda küçük disk, "2023 doğumlu · Kırmızı", "12.05.2023 – 03.06.2025 · Değiştirildi"

**S15 — Kraliçe ekle / değiştir formu**
- "Doğum yılı" (ipucu "Bilmiyorsan boş bırak. Bu yıl doğanların rengi: Yeşil.") — yanında seçilen yıla göre renk diski önizlemesi
- "Sırtı boyalı mı?" → segmentli seçim: İşaretli / İşaretsiz
- "Nereden geldi?" → çipler: Kendi üretimim / Satın alındı / Oğul / Bilinmiyor
- "Kovana verildiği gün" (GG.AA.YYYY)
- Değiştirirken: "Önceki kraliçeye ne oldu?" (çipler)
- "Not (isteğe bağlı)", düğmeler "Kraliçeyi kaydet" / "Vazgeç"

### 5.7 Ayarlar ve senkron

**S16 — Ayarlar**
- "Senkron durumu" satırı (alt metin "Kayıtlar güncel" ya da "İnternet yok · 2 kayıt bekliyor")
- "Hesap" bölümü: "Giriş yapılan e-posta" / ali@ornek.com, "Çıkış yap" (tehlikeli/kırmızı tonda) → onay penceresi "Çıkış yapılsın mı?" / "Gönderilmemiş kayıtların telefonda kalır; tekrar giriş yapınca gönderilir."
- İleride eklenecek satırları da göster: Bildirimler, Abonelik, Hukuki metinler (Aydınlatma Metni, Gizlilik, Kullanım Koşulları), Verileri dışa aktar, Hesabı sil

**S17 — Senkron durumu**
- Durum kartı: "Kayıtlar güncel" / "Kayıtlar gönderiliyor…" / "İnternet yok" / "Gönderilemedi" / "Oturum kapalı" / "Güncelleme gerekli" + "Son senkron: 5 dk önce"
- "Gönderilmeyi bekleyenler" listesi: tür (Arılık, Kovan, Kraliçe…), "2 kez denendi", hata nedeni ("Bağlantı yoktu")
- Boş: "Bekleyen kayıt yok. Her şey sunucuda."
- Birincil düğme: "Şimdi senkronla"

**S18 — Senkron şeridi** (sekme ekranlarının üstünde ince şerit; 5 durum)
- Gönderiliyor: "Kayıtlar gönderiliyor…"
- Çevrimdışı: "İnternet yok. Kayıtların telefonda; bağlantı gelince gönderilecek." + "2 kayıt bekliyor"
- Hata: "Kayıtlar gönderilemedi, birazdan tekrar denenecek."
- Oturum kapalı: "Kayıtları göndermek için tekrar giriş yap."
- Güncelleme gerekli: "Kayıtları göndermek için uygulamayı güncellemen gerekiyor."
- Her şey yolundaysa şerit görünmez. Şeride dokununca Senkron durumu ekranı açılır ("Ayrıntılar").

**S19 — Hata ekranı** (beklenmeyen hata): ikon, "Bir şeyler ters gitti", "Kayıtlarınız telefonda güvende. Tekrar deneyin; sorun sürerse uygulamayı yeniden açın.", "Tekrar dene".

### 5.8 İleride gelecek ekranlar (zaman kalırsa)

- **F01 Kovan detayı**: üstte özet kartı (numara, ad, durum, kraliçe, son denetim), altında zaman çizelgesi (denetim, ilaçlama, besleme, sağım, taşıma, kraliçe değişimi; her biri kendi ikonuyla). Eylemler: Denetle, İlaçla, Besle, Sağ, Taşı.
- **F02 Denetim formu** (sahada en çok kullanılacak ekran): çerçeve sayıları sayaçla (arılı 8, yavrulu 5, ballı 3), kraliçe durumu segmentli seçim (görüldü / yumurta görüldü / görülmedi / kraliçesiz), varroa (yöntem: alkol yıkama / şeker silkeleme / yapışkan tabla; akar sayısı 3, örnek 300 → %1 otomatik), mizaç çipleri (sakin / sinirli / saldırgan), not, altta sabit "Kaydet".
- **F03 Toplu denetim**: "Kovan 3 / 24", ileri / geri / atla, sonunda oturum özeti.
- **F04 Takvim**: günlük / haftalık / aylık görünüm, görev kartları (bekliyor / tamamlandı / ertelendi), görev detayı.
- **F05 Hava**: bugün + 7 gün, "Denetim için uygun" göstergesi, don/rüzgâr uyarısı.
- **F06 İlaçlama / Besleme / Bal sağımı formları**: ilaçlamada arınma süresi ("6 gün kaldı"), sağımda arınma süresi bitmemişse uyarı kutusu.
- **F07 QR tarayıcı ve QR etiket önizlemesi**.
- **F08 Abonelik (paywall)**: ücretsiz sürümde 5 kovan sınırı, Pro aylık/yıllık kartları.

---

## 6. Ortak bileşenler

Her biri **normal, basılı, devre dışı** ve gerekiyorsa **hata, yükleniyor, seçili** durumlarıyla tek bir "bileşen sayfasında" gösterilsin:

| Bileşen | Kullanıldığı yer |
|---|---|
| Metin stilleri | başlık, alt başlık, gövde, yardımcı metin, etiket, düğme yazısı |
| Düğme | birincil, ikincil, tehlikeli, metin düğmesi; ikonlu/ikonsuz; yükleniyor |
| Yazı kutusu | etiket + kutu + ipucu satırı + ikonlu hata; tek satır ve çok satır (not) |
| 6 haneli kod girişi | S02 |
| Kart | arılık kartı, kovan kartı, özet kartı |
| Liste öğesi | sol ikon, başlık + alt metin, sağda değer ya da ok (Ayarlar) |
| Sayaç (– / +) | toplu kovan, ileride denetim formu |
| Segmentli seçim | 2–4 seçenek (işaretli/işaretsiz) |
| Çip | filtre çipleri (sayılı), tek seçimli çip grubu |
| Alt sayfa (bottom sheet) | iklim bölgesi, konum izni, durum değiştirme |
| Boş durum | ikon + başlık + açıklama + eylem |
| Senkron şeridi | 5 durum (S18) |
| Uyarı kutusu | bilgi / uyarı / hata / başarı |
| Kraliçe diski / rozeti | 5 renk, içinde doğum yılı; büyük (S14) ve küçük (liste) boyut |
| Durum etiketi | Aktif / Öldü / Satıldı / Birleştirildi |
| Sekme çubuğu | 4 sekme (Ana Sayfa, Arılıklar, Takvim, Ayarlar), etkin/edilgin |
| Ekran başlığı (üst çubuk) | geri düğmesi, başlık, sağda isteğe bağlı eylem |
| İlerleme göstergesi | "Adım 1 / 3" |
| Onay kutusu | seçim modu |

---

## 7. Örnek veri (tüm ekranlarda bunu kullan)

- İşletme: **Karaca Arıcılık**, kullanıcı e-postası: **ali@ornek.com**
- Arılıklar: **Yayla Arılığı** (24 kovan, konum kayıtlı, İç Anadolu), **Köy Bahçesi** (8 kovan, konum yok), **Kestane Ormanı** (12 kovan, konum kayıtlı, Karadeniz kıyı)
- Kovanlar: No. 1–24; No. 3 "Kraliçe Ana", No. 7 "Sağlam 7"; No. 11 ve 15 "Öldü", No. 20 "Satıldı", No. 22 "Birleştirildi"
- Kraliçe (No. 7): 2025 doğumlu, mavi işaretli, satın alındı, 12.05.2025'te verildi; önceki: 2023 doğumlu kırmızı, değiştirildi
- Senkron: "İnternet yok · 2 kayıt bekliyor", son senkron 5 dk önce

---

## 8. Mevcut tasarım (referans)

Şu anki uygulamanın değerleri aşağıda. **Bölüm 0'da aksi yazmıyorsa** bunlardan tamamen farklı bir tasarım yapılabilir; yalnızca ne olduğunu bilmen için.

- Birincil renk bal sarısı `#F7B618` (üstünde koyu yazı `#1F1709`), ikincil kestane `#5E3A12`
- Zemin `#FBF7EE` (krem), kart `#FFFFFF`, kenar `#DCD2C0`
- Durum: yeşil `#1B6E3A`, turuncu `#A14B00`, kırmızı `#B3261E`, mavi `#1B5E9E`
- Yazı tipi IBM Plex Sans (400/600/700); başlık 28 px, gövde 18 px
- Köşeler 8 / 12 / 16 px; kartlarda gölge yok; kontroller 60 px yüksekliğinde
- İmza öğe: kovan numarasının bir "plaka" gibi gösterilmesi

---

## 9. Teslim biçimi (geliştiricinin koda aktarabilmesi için)

**Tek bir HTML dosyası** (CSS dosyanın içinde, dış bağlantı olarak yalnızca Google Fonts). Dosyada:

1. **`:root` bloğunda bütün tasarım değerleri**, aşağıdaki adlarla CSS değişkeni olarak (yeni değer gerekirse aynı kalıpla ekle):

   ```css
   :root {
     /* Renkler */
     --color-primary: #...;          --color-primary-pressed: #...;   --color-on-primary: #...;
     --color-primary-border: #...;   --color-primary-soft: #...;
     --color-secondary: #...;        --color-secondary-pressed: #...; --color-on-secondary: #...;
     --color-background: #...;       --color-surface: #...;           --color-surface-alt: #...;
     --color-border: #...;           --color-border-strong: #...;
     --color-text: #...;             --color-text-muted: #...;        --color-text-disabled: #...;
     --color-disabled-background: #...;
     --color-success: #...;  --color-success-background: #...;
     --color-warning: #...;  --color-warning-background: #...;
     --color-danger: #...;   --color-danger-background: #...;  --color-danger-pressed: #...; --color-on-danger: #...;
     --color-info: #...;     --color-info-background: #...;
     /* Yazı: her stil için boyut / satır yüksekliği / kalınlık */
     --font-family: '...';
     --type-title: 28px/34px 700;   --type-subtitle: ...;  --type-body: ...;  --type-body-strong: ...;
     --type-caption: ...;  --type-caption-strong: ...;  --type-label: ...;  --type-button: ...;
     /* Boşluk, köşe, ölçü */
     --space-xs: 4px; --space-sm: 8px; --space-md: 12px; --space-lg: 16px; --space-xl: 24px; --space-2xl: 32px;
     --space-screen: ...;           /* ekran kenar boşluğu */
     --radius-sm: ...; --radius-md: ...; --radius-lg: ...;
     --control-height: ...;          /* düğme ve yazı kutusu yüksekliği (≥ 56px) */
     --tabbar-height: ...;
     --shadow-sheet: ...;            /* gölge kullanılıyorsa: x y blur renk */
   }
   ```
   Yazı stillerinin değerlerini ayrıca açık bir tablo olarak da yaz (ör. "Gövde: 18 px / 26 px / 400").

2. **Bileşen sayfası** (Bölüm 6), her bileşen bütün durumlarıyla.
3. **Ekranlar**: her biri 390 px genişliğinde bir telefon çerçevesinde, üstünde kimliği ve adıyla (ör. "S07 — Arılık listesi"). Boş / hata / yükleniyor durumları ayrı çerçeve olarak.
4. **Ekran sonunda kısa bir "Tasarım notları" bölümü**:
   - kullanılan ikonların listesi (Material Community Icons adlarıyla, hangi ekranda/bileşende),
   - mevcut tasarıma göre büyük değişiklikler ve nedenleri,
   - önerdiğin metin değişiklikleri (eski → yeni),
   - gezinmeye dair önerilerin (varsa),
   - kontrast kontrolü: ana metin/zemin, birincil düğme yazısı/zemini, durum renkleri için oranlar.

HTML'de JavaScript gerekmez. Sınıf adları ve yapı serbest; önemli olan değerlerin `:root`'ta ve ekranların kimlikleriyle etiketli olması.
