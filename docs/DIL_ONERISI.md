# Öneri: uygulamaya yeni diller ve ülkeler

**Durum:** Eymen'in onayını bekliyor (karar **K6**). Onaydan önce kod yazılmaz. İsteyen: Faruk, 2026-12-26. Aynı gün iki değişiklik istedi: İran ve Çin şimdilik kapsam dışı; takvim ve ilaç bilgisi eklenen her ülkeye uyarlanmalı. Görevler: `TODO.md` → Faz 8.

## Arıcılığın en yoğun olduğu ülkeler

Sıralama kovan sayısına göre.

| # | Ülke | Kovan (milyon) | Bal, 2024 (ton) | Dil | Uygulamadaki durumu |
|---|---|---|---|---|---|
| 1 | Hindistan | 12,6 | 146.000 | Hintçe (ve İngilizce) | yeni yazı tipi gerekir |
| 2 | Çin | 9,4 | 444.800 | Çince (basitleştirilmiş) | **şimdilik kapsam dışı** |
| 3 | Türkiye | 8,2 | 95.492 | Türkçe | var |
| 4 | İran | 7,4 | 80.249 | Farsça | **şimdilik kapsam dışı** |
| 5 | Etiyopya | 6,1 | 85.960 | Amharca | yeni yazı tipi gerekir |
| 6 | Rusya | 3,1 | 65.455 | Rusça | bugünkü yazı tipiyle olur |
| 7 | Arjantin | 3,0 | 69.298 | İspanyolca | bugünkü yazı tipiyle olur |
| 8 | Tanzanya | 2,9 (2019) | 31.902 | Svahili | bugünkü yazı tipiyle olur |
| 9 | ABD | 2,7 | 60.960 | İngilizce | bugünkü yazı tipiyle olur |
| 10 | Meksika | 2,2 | 57.430 | İspanyolca | bugünkü yazı tipiyle olur |

Bal üretiminde ilk 10'a giren, kovan listesinde olmayan ülke **Brezilya** (67.314 ton, Portekizce). İspanya da büyüktür: FAO 2022'ye göre 2,4, AB 2024'e göre 2,8 milyon kovan.

Avrupa'da arıcı sayısı en yüksek ülkeler (AB, 2024): Almanya 153.903, Polonya 99.246, İtalya 85.832, Fransa 68.571. İlk listeye girmiyorlar; sonraki aday Almanca ve Lehçe.

**Verinin sınırı:** FAO'nun ülke tablosuna doğrudan bakılmadı. Kovan sayıları FAO'nun 2022 verisini aktaran bir siteden alındı; sıralama, FAO'nun 2019 verisini kullanan bir makaleyle karşılaştırıldı. Tanzanya'nın sayısı ve sırası bu makaleden. Çin'in bal üretimini Destatis 456.000 ton veriyor.

## Kapsam

**7 yeni dil:** İngilizce, İspanyolca, Rusça, Portekizce, Svahili, Hintçe, Amharca.
**8 yeni ülke:** ABD, Arjantin, Meksika, Brezilya, Rusya, Hindistan, Etiyopya, Tanzanya.

İran ve Çin çıkarıldı. Ayrı bir engel de olabilir: Google Play'in yardım tablosunun arama özetine göre iki ülkede de abonelik satılamıyor (doğrulanmadı). Geri alınırlarsa Farsça sağdan sola düzen, Çince büyük bir yazı tipi ister.

## Takvim ve ilaç bilgisini ülkelere uyarlama

**Bugünkü durum.** İçerik yalnızca Türkiye'ye göre yazıldı ve kod da bunu varsayıyor:

- Arılık kaydında ülke yok. İklim profilleri il plakasına (01–81) bağlı (`src/domain/reference/climate-profile.ts`).
- İklim profili seçilmemiş arılıkta kurallar Türkiye geneli ayları kullanıyor (`src/domain/calendar/season.ts`: kritik ilkbahar Ocak–Mart, sonbahar bakımı Eylül). Arjantin'de mevsimler ters olduğu için öneri yaklaşık altı ay kayar.
- İlaç listesi Türkiye'de ruhsatlı ürünler. Başka ülkede ürün, doz ve arınma süresi farklı olabilir.
- Varroa kuralları ilaçlamayı varsayıyor. Yayınlara göre Brezilya'da koloniler genellikle varroaya karşı ilaçlanmıyor; orada aynı öneri yanlış olabilir.
- Bitki adları, doz ve arınma notları Türkçe metin olarak saklanıyor; onların da çevrilmesi gerekir.

**Önerilen yol.**

1. **Ülke arılığa bağlanır, telefonun diline değil.** Telefonu İngilizce olan Türkiye'deki arıcı yine Türkiye takvimini görür.
2. **Her ülkenin kendi içerik paketi olur:** iklim bölgeleri ve ayları, nektar bitkileri, ruhsatlı ilaçlar, ülkeye uymayan kuralların listesi.
3. **Paketi onaylanmamış ülkede takvim önerileri ve hazır ilaç listesi kapalı kalır.** Ekranda nedeni yazar; arıcı ilacı elle girer. Türkiye içeriği hiçbir zaman yedek olarak kullanılmaz.
4. **Bir ülke, paketi hazır olunca "destekleniyor" diye tanıtılır.** Dil daha önce eklenebilir.
5. **Her paketi o ülkeden bir veteriner hekim ve bir arıcılık uzmanı onaylar.** Doz ve arınma süresi yalnızca ruhsatlı etiketten alınır, tahmin yazılmaz.

**Kaynak bulma durumu** (ilk arama; belgeler henüz tek tek okunmadı):

| Ülke | İlaç kaynağı | Takvim kaynağı | Durum |
|---|---|---|---|
| ABD | EPA'nın kovan içi varroa ürünleri listesi | eyaletlere göre değişir, aranacak | ilaçta en hazır ülke |
| Arjantin | SENASA varroa rehberi; güncel ürün listesi bulunmadı | INTA rehberleri; ayların bölgeye göre uyarlanması gerektiğini söylüyor | orta |
| Meksika | SADER/SENASICA rehberleri; ürün listesi bulunmadı | arıcılık atlasından söz ediliyor, aranacak | orta |
| Rusya | devlet veteriner ilaç kaydı (Vidal aktarıyor) | bölgesel takvim bulunmadı | orta |
| Brezilya | koloniler genellikle ilaçlanmıyor (Embrapa) | aranacak | varroa kuralı değişmeli |
| Hindistan | resmî ilaç önerisi bulunmadı | hükûmet raporunda bölgesel çiçeklenme takvimleri | zayıf; ikinci arı türü de var (*Apis cerana*) |
| Etiyopya | bulunmadı | iki hasat dönemi: Ekim–Kasım ve Nisan–Haziran (GIZ) | zayıf |
| Tanzanya | bulunmadı | bulunmadı | en zayıf |

**Önerilen ülke sırası:** önce ABD (resmî ilaç listesi açık, dil İngilizce), sonra Arjantin (ters mevsimi sınar), Meksika, Brezilya, Rusya. Hindistan, Etiyopya ve Tanzanya yerel uzman bulununca.

## Önerilen iş sırası

1. **T8.1** Dil altyapısı ve İngilizce.
2. **T8.2** Ülkeye göre takvim ve ilaç altyapısı.
3. **T8.3** Ülke içerikleri; her ülke ayrı PR.
4. **T8.4** İspanyolca, Rusça, Portekizce (Brezilya), Svahili. Nunito bu dillerin harflerini içeriyor.
5. **T8.5** Hintçe ve Amharca. Yeni yazı tipi gerekir.

## Eymen'in karar vereceği beş şey (K6)

1. **Hangi diller ve ülkeler?** Öneri: ilk aşamada İngilizce ve ABD, ardından İspanyolca ve Arjantin.
2. **Ne zaman?** Öneri: Türkçe yayından (T7.7) sonra. Erken başlarsa beta ve yayın gecikir.
3. **Ülke arılığa nasıl yazılsın?** Öneri: arılık formunda seçilsin, telefonun bölgesi hazır gelsin. Mevcut arılıklar Türkiye olur. Yeni migration ve senkron değişikliği gerekir.
4. **İçeriği hazır olmayan ülkede ne görünsün?** Öneri: kayıt tutma, QR ve hava açık; takvim önerileri ve hazır ilaç listesi kapalı.
5. **Çeviriyi ve ülke içeriğini kim onaylasın?** Öneri: taslağı Claude yazar; çeviriyi o dili bilen bir arıcı, ilaç bilgisini o ülkenin veteriner hekimi onaylar. Uzman bulma ve ücreti ayrıca konuşulmalı. Hukuki metinler her ülke için hukukçu ister.

## İşin boyutu

- `tr.json`: 909 metin, yaklaşık 3.300 kelime. Her dil bu kadar çeviri ve sonraki her yeni metinde bir çeviri daha demek.
- Ülke içeriği çeviriden büyük iş. Türkiye için 9 iklim profili, 26 nektar satırı ve 11 ilaç derlendi; uzman onayı hâlâ bekliyor. Her ülke benzer bir derleme ister ve ruhsatlar değiştikçe güncellenmeli.
- `t()` bugün yalnızca Türkçe okuyor; dil seçimi yok.
- Türkçeye sabit yerler: tarih ve ondalık biçimi (`src/lib/format.ts`), sıralama ve büyük/küçük harf (`'tr'`), sesli not dili (`tr-TR`), CSV biçimi, izin metinleri (`app.config.ts`), giriş kodu e-postası (`supabase/templates`), mağaza metinleri (`store/`).
- Rusça gibi dillerde çoğul kuralları farklı; sayı içeren metinler ayrıca ele alınmalı.

## Kaynaklar

- Kovan sayıları (FAO 2022 aktarımı): <https://hivemindguide.com/stats/honey-bee-population-statistics-2026/>
- Kovan sıralaması (FAO 2019): <https://managementjournal.usamv.ro/pdf/vol.24_3/Art73.pdf>
- Bal üretimi (FAO 2024 aktarımı): <https://statisticsoftheworld.com/honey-production-by-country>
- Dünya toplamı ve ilk üç üretici (Destatis, FAO 2024): <https://www.destatis.de/EN/Themes/Countries-Regions/International-Statistics/Data-Topic/AgricultureForestryFisheries/Bees.html>
- AB kovan ve arıcı sayıları (Avrupa Komisyonu): <https://agriculture.ec.europa.eu/farming/animal-products/honey_en>
- Google Play ülke desteği: <https://support.google.com/googleplay/android-developer/answer/10532353>
- ABD ilaç listesi (EPA, Ocak 2025 kopyası): <https://19january2025snapshot.epa.gov/pollinator-protection/epa-registered-pesticide-products-approved-use-against-varroa-mites-bee-hives>
- Arjantin varroa rehberi (SENASA): <https://argentina.gob.ar/sites/default/files/2018/07/13-07-22_varroosis_senasa.pdf>
- Arjantin iyi uygulama rehberi (INTA): <https://ifab.conicet.gov.ar/wp-content/uploads/sites/200/2025/11/Buenas-practicas-apicolas.-Recomendaciones-para-el-productor.-web-inta.pdf>
- Meksika bal üretimi rehberi (SADER, 2019): <https://www.gob.mx/cms/uploads/attachment/file/859834/Manual_de_BPP_en_la_Producci_n_de_Miel_2019.pdf>
- Rusya arı ilaçları (Vidal): <https://www.vidal.ru/veterinar/kfu/preparaty_primeniaemye_pri_bolezniah_pchel>
- Brezilya'da varroa (Embrapa): <https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1145963/1/Varroa-destructor-in-Africanized-honey-bees-in-Brazil.pdf>
- Hindistan arıcılık raporu (2019): <https://eacpm.gov.in/wp-content/uploads/2019/06/Report-of-the-Beekeeping-Development-Committee_Inner_Part-I.pdf>
- Etiyopya sektör özeti (GIZ): <https://www.giz.de/en/downloads/GBN_Sector%20Brief_%C3%84thiopien_HonigBienenwachs_E_Web.pdf>
