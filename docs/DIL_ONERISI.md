# Öneri: uygulamaya yeni diller

**Durum:** Eymen'in onayını bekliyor (karar **K6**). Onaydan önce kod yazılmaz. İsteyen: Faruk, 2026-12-26. Görevler: `TODO.md` → Faz 8.

## Arıcılığın en yoğun olduğu ülkeler

Sıralama kovan sayısına göre.

| # | Ülke | Kovan (milyon) | Bal, 2024 (ton) | Dil | Uygulamadaki durumu |
|---|---|---|---|---|---|
| 1 | Hindistan | 12,6 | 146.000 | Hintçe (ve İngilizce) | yeni yazı tipi gerekir |
| 2 | Çin | 9,4 | 444.800 | Çince (basitleştirilmiş) | yeni yazı tipi gerekir |
| 3 | Türkiye | 8,2 | 95.492 | Türkçe | var |
| 4 | İran | 7,4 | 80.249 | Farsça | yeni yazı tipi ve sağdan sola düzen gerekir |
| 5 | Etiyopya | 6,1 | 85.960 | Amharca | yeni yazı tipi gerekir |
| 6 | Rusya | 3,1 | 65.455 | Rusça | bugünkü yazı tipiyle olur |
| 7 | Arjantin | 3,0 | 69.298 | İspanyolca | bugünkü yazı tipiyle olur |
| 8 | Tanzanya | 2,9 (2019) | 31.902 | Svahili | bugünkü yazı tipiyle olur |
| 9 | ABD | 2,7 | 60.960 | İngilizce | bugünkü yazı tipiyle olur |
| 10 | Meksika | 2,2 | 57.430 | İspanyolca | bugünkü yazı tipiyle olur |

Bal üretiminde ilk 10'a giren, kovan listesinde olmayan ülke **Brezilya** (67.314 ton, Portekizce). İspanya da büyüktür: FAO 2022'ye göre 2,4, AB 2024'e göre 2,8 milyon kovan.

Avrupa'da arıcı sayısı en yüksek ülkeler (AB, 2024): Almanya 153.903, Polonya 99.246, İtalya 85.832, Fransa 68.571. İlk listeye girmiyorlar; sonraki aday Almanca ve Lehçe.

**Verinin sınırı:** FAO'nun ülke tablosuna doğrudan bakılmadı. Kovan sayıları FAO'nun 2022 verisini aktaran bir siteden alındı; sıralama, FAO'nun 2019 verisini kullanan bir makaleyle karşılaştırıldı. Tanzanya'nın sayısı ve sırası bu makaleden. Çin'in bal üretimini Destatis 456.000 ton veriyor.

## Önerilen sıra

Listedeki ülkeler Türkçe dışında 8 dil ediyor, Brezilya ile 9. Hepsini birden eklemek yerine:

1. **Altyapı ve İngilizce** (T8.1).
2. **İspanyolca, Rusça, Portekizce (Brezilya), Svahili** (T8.2). Nunito bu dillerin harflerini içeriyor.
3. **Hintçe, Çince, Amharca** (T8.3). Nunito'da bu harfler yok. Çince yazı tipi uygulamayı büyütür; telefonun kendi yazı tipi de seçenek.
4. **Farsça** (T8.4). Bütün ekranların sağdan sola düzeni denenmeli.

## Eymen'in karar vereceği dört şey (K6)

1. **Hangi diller?** Öneri: şimdilik yalnızca 1. ve 2. adım onaylansın. 3. ve 4. adım talebe göre.
2. **Ne zaman?** Öneri: Türkçe yayından (T7.7) sonra. Erken başlarsa beta ve yayın gecikir.
3. **Yurt dışındaki arıcı ne görecek?** İklim profilleri 81 ile, ilaç listesi Türkiye'deki ruhsatlara göre. Yalnızca metni çevirmek yurt dışındaki arıcıya yanlış takvim ve ilaç bilgisi verebilir. Öneri: Türkiye dışındaki arılıkta takvim önerileri ve hazır ilaç listesi kapalı olsun; kayıt tutma, QR ve hava açık kalsın. Ülke içeriği ayrı iştir.
4. **Çeviriyi kim onaylayacak?** Öneri: taslağı Claude yazar, o dili bilen bir arıcı okur. İlaç, arınma süresi ve hesap silme metinleri onaysız yayımlanmaz. Hukuki metinler her ülke için ayrıca hukukçu ister.

## İşin boyutu

- `tr.json`: 909 metin, yaklaşık 3.300 kelime. Her dil bu kadar çeviri ve sonraki her yeni metinde bir çeviri daha demek.
- `t()` bugün yalnızca Türkçe okuyor; dil seçimi yok.
- Türkçeye sabit yerler: tarih ve ondalık biçimi (`src/lib/format.ts`), sıralama ve büyük/küçük harf (`'tr'`), sesli not dili (`tr-TR`), CSV biçimi, izin metinleri (`app.config.ts`), giriş kodu e-postası (`supabase/templates`), mağaza metinleri (`store/`).
- Rusça gibi dillerde çoğul kuralları farklı; sayı içeren metinler ayrıca ele alınmalı.

## Mağaza uyarısı

Google Play yardım tablosunun arama özetine göre **İran ve Çin'de yalnızca ücretsiz uygulama** indirilebiliyor, abonelik satılamıyor. Apple da 2018'de İran için App Store olmadığını bildirmişti. İkisinin bugünkü durumu doğrulanamadı; Farsça ve Çinceye başlamadan önce Play Console ve App Store Connect'ten bakılmalı.

## Kaynaklar

- Kovan sayıları (FAO 2022 aktarımı): <https://hivemindguide.com/stats/honey-bee-population-statistics-2026/>
- Kovan sıralaması (FAO 2019): <https://managementjournal.usamv.ro/pdf/vol.24_3/Art73.pdf>
- Bal üretimi (FAO 2024 aktarımı): <https://statisticsoftheworld.com/honey-production-by-country>
- Dünya toplamı ve ilk üç üretici (Destatis, FAO 2024): <https://www.destatis.de/EN/Themes/Countries-Regions/International-Statistics/Data-Topic/AgricultureForestryFisheries/Bees.html>
- AB kovan ve arıcı sayıları (Avrupa Komisyonu): <https://agriculture.ec.europa.eu/farming/animal-products/honey_en>
- Google Play ülke desteği: <https://support.google.com/googleplay/android-developer/answer/10532353>
- App Store ve İran (2018): <https://www.macrumors.com/2018/03/15/app-store-unavailable-in-iran>
