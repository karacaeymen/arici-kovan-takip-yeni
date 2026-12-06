# İçerik tabloları (referans verisi taslağı)

Bu klasör, uygulamanın referans tablolarına girecek ilk içeriği tutar: iklim profilleri, ilin hangi profile bağlı olduğu, nektar akışları ve arı ilaçları. Eymen bu dosyalardan T4.2 görevinde seed dosyalarını üretecek (`supabase/seed/reference/{climate_profiles,nectar_flows,treatment_products}.sql`). Sunucuda her satır `reference_items(table_name, code, sort_order, data jsonb)` olarak saklanır; `code` sütunu bu yüzden küçük harfli, ASCII ve snake_case'tir ve değişmemelidir.

Derleme tarihi: 6 Aralık 2026. Önceki araştırma notu: `aricilik-icerik-arastirmasi.html` (4 Aralık 2026).

> **İlaç verisi tavsiye değildir.** `ilac_urunleri.csv` yalnızca kayıt tutmak ve hatırlatma için hazırlandı. Doz, süre ve arınma bilgisi ürünün kutusundaki prospektüs ve veteriner hekimin talimatıyla karşılaştırılmadan uygulamada gösterilmemelidir. HBS'den ya da ürünün kendi özetinden (ÜÖÖ) gelmeyen her değer veteriner onayı ister.

## Dosyalar

| Dosya | İçerik | Satır |
|---|---|---|
| `iklim_profilleri.csv` | Arıcılık takviminin ay kaydırmasında kullanılacak bölgesel profiller | 9 |
| `il_profil_eslesmesi.csv` | 81 ilin her birinin bağlı olduğu profil | 81 |
| `nektar_akislari.csv` | Önemli nektar, polen ve salgı kaynakları, bölge/il ve aylar | 26 |
| `ilac_urunleri.csv` | Türkiye'de ruhsatlı görünen arı ilaçları (hepsi varroa ürünü) | 11 |

### Ortak biçim kuralları
- Kodlama UTF-8 (BOM yok), satır sonu LF. Virgül içeren hücreler çift tırnak içindedir.
- Aylar 1–12 sayıdır. Aralık `5-7` biçimindedir. Birden fazla değer `;` ile ayrılır (`Csa;Cfa`, `6-7;8-10`).
- `kaynak` sütunu aşağıdaki "Kaynaklar" tablosundaki kısa adları `;` ile ayırarak listeler.
- Boş hücre "kaynakta bulunamadı" demektir. Tahmin yapılmadı.

### Durum değerleri (`durum`)
| Değer | Anlamı |
|---|---|
| `kaynakta_dogrulandi` | Satırdaki dolu hücreler birincil ya da resmî bir kaynakta okundu (HBS, ürün özeti, Enstitü yayını, MGM). |
| `ikincil_kaynak` | Bilgi bir kopyadan alındı (ör. vetrehberi.com prospektüs kopyası, Vikipedi). Asıl kaynakla karşılaştırılmalı. |
| `uzman_onayi_gerekli` | Değer türetildi, ülke geneli bir ifade bölgeye uygulandı ya da kaynaklar çelişiyor. Uzman (Enstitü, ziraat mühendisi, veteriner) bakmadan yayına girmemeli. |

`durum` satırın tamamı için verilir. Satırda bir hücre bile türetilmişse satır `uzman_onayi_gerekli` olur.

## Sütunlar

### `iklim_profilleri.csv`
| Sütun | Anlamı |
|---|---|
| `code` | Profil kodu (ör. `karadeniz_dogu`). |
| `ad` | Ekranda görünecek ad. |
| `kapsadigi_bolge` | Profilin kapsadığı iller. |
| `koppen_siniflari` | Bu illerin merkez istasyonlarında MGM'nin bulduğu Köppen sınıfları (1991–2020). |
| `kritik_ilkbahar_aylari` | Kovanın açılmadığı, kek verilen dönem. |
| `ilk_denetim_ayi` | İlk kovan kontrolünün yapılabileceği ay. |
| `ana_akim_aylari` | Esas nektar/salgı akımı. Bu dönemde ilaç ve şurup verilmez. |
| `sonbahar_bakimi_baslangic_ayi` | Sonbahar beslemesi ve kışa hazırlık başlangıcı. |
| `kislatma_baslangic_ayi` | Kışlatma başlangıcı. |
| `tipik_son_don_ayi` | İlkbaharda son donun tipik görüldüğü ay. |
| `notlar` | Değerin nereden geldiği, sınırlamalar. |
| `kaynak`, `durum` | Yukarıya bakın. |

Profiller 7 coğrafi bölgeden çıkarıldı. Kaynakların açıkça ayrıştığı iki yerde bölündü: Marmara (Trakya'da ayçiçeği; Güney Marmara'da kestane, püren) ve Karadeniz (Doğu'da püren, yüksek yayla; Batı'da ıhlamur). Karadeniz sınırı TÜİK İBBS TR8/TR9 ayrımına göre çizildi.

**Bütün profiller `uzman_onayi_gerekli`.** Bölgeye özgü aylar için resmî bir kaynak açılamadı. Kritik ilkbahar (Ocak–Mart, Uğurlutepe) ve sonbahar bakımı (Eylül, HAYGEM) ülke geneli ifadelerdir; uyumsuz oldukları açık olan profillerde (Doğu Anadolu kritik ilkbahar, Ege sonbahar) boş bırakıldı. `ilk_denetim_ayi`, `kislatma_baslangic_ayi` ve `tipik_son_don_ayi` hiçbir kaynakta ay olarak bulunamadı; hepsi boş. Uygulama ilk denetimi şimdilik ay yerine hava kuralıyla (rüzgârsız, ~13°C üstü; araştırma notu) önerebilir.

### `il_profil_eslesmesi.csv`
| Sütun | Anlamı |
|---|---|
| `plaka` | İki haneli plaka kodu (`01`–`81`). |
| `il` | İl adı. |
| `profil_code` | `iklim_profilleri.csv` içindeki `code`. |
| `kaynak`, `durum` | Bölge üyeliği Vikipedi'deki il tablosundan (ikincil kaynak). |

`uzman_onayi_gerekli` olan iller: İstanbul (iki yakası farklı kesimde), Bolu ve Düzce (bölgesi Karadeniz, İBBS'de Doğu Marmara), Bayburt (bölgesi Karadeniz, İBBS'de Kuzeydoğu Anadolu, iklimi Dsb), Tokat (Sıralı onu Doğu Karadeniz'de sayıyor, İBBS'de Batı Karadeniz).

### `nektar_akislari.csv`
| Sütun | Anlamı |
|---|---|
| `code` | Satır kodu. Aynı bitki farklı bölgelerde ayrı satırdır (`kestane_karadeniz`). |
| `bitki_tr` | Türkçe ad. |
| `bitki_latince` | Bilimsel ad. **Kaynaklarda yok, genel botanik bilgiden yazıldı**; ad belirsiz olan bitkilerde (püren, deve dikeni, kekik, kır yoncası) boş bırakıldı. Ziraat mühendisi kontrol etmeli. |
| `kaynak_turu` | `nektar`, `polen` ya da `salgi` (böcek salgısı/balözü, ör. çam balı). |
| `profil_code_veya_il` | Bitkinin yeri. `;` ile ayrılmış liste; her öğe ya bir profil kodudur (`trakya`) ya da `il:<İl adı>` (`il:Muğla`). Kaynak il saydıysa il yazıldı, bölge saydıysa profil yazıldı. (İstenen başlık `profil_code veya il` idi; boşluksuz yazıldı.) |
| `baslangic_ayi`, `bitis_ayi` | Çiçeklenme ya da akım ayları (1–12). |
| `onem` | `yuksek`, `orta`, `dusuk`. Yalnızca kaynak açıkça "önemli asıl akım" ya da benzeri dediyse dolduruldu, gerisi boş. |
| `bal_tipi` | Elde edilen balın adı. |
| `kaynak`, `durum` | Yukarıya bakın. |

Satır notları:
- `ayicegi_trakya`, `ayicegi_guney_marmara`: Temmuz, bitki için genel olarak verildi.
- `kestane_*`: Haziran–Temmuz; Sıralı kestaneyi Karadeniz, Ege ve Akdeniz'de de sayıyor. Ege ve Akdeniz satırı bölgenin tamamına genelleme olduğu için uzman onayı ister.
- `ihlamur`: Kaynak "Trakya Bölgesi" diyor, `trakya` profili yazıldı.
- `akasya`: Yalnızca Ankara Üniv. ders notu Marmara ve Karadeniz'de önemli akım diyor; ay bilgisi bulunamadı.
- `puren`: Kaynakta ayrıca Hemşin (Rize) ve "Çoruh" geçiyor; Çoruh hangi ile denk gelir belirsiz olduğu için yazılmadı.
- `deve_dikeni`, `nane`: Kaynaktaki "Çoruh" yazılmadı (yukarıdaki nedenle).
- `cam_salgi`: Ağustos–Kasım, arıcıların kovanları çam alanlarına götürdüğü aylardır. Balıkesir (Edremit) ve İstanbul (Büyükada, Heybeliada) kaynağa göre eklendi. Ankara Üniv. notu çam balının kışlık yem olarak kovanda bırakılmamasını söylüyor.
- `narenciye_portakal`: Nisan'da çiçeklenir, akış yaklaşık üç hafta sürer.
- `hayit`: Kaynağın PDF metni bu bölümde karışık okundu; yalnızca Pozantı (Adana) net. Uzman onayı ister.
- `kir_yoncasi`: Kaynak "Karadeniz ve Akdeniz'den İç Anadolu'ya geçiş alanları" diyor; `ic_anadolu` yazılması bir genellemedir.
- `taflan`: Kaynak hem polen hem nektar diyor; ilkbahar polen değeri vurgulandığı için `polen` seçildi. Balının kokusu hoş değil.
- `orman_gulu`: Zehirli "deli bal" verir; bu yörelerde bal yerine koloni geliştirme önerilir. Uygulamada uyarı olarak kullanılmalı.
- `ballibaba_beyaz`: Arılar yalnızca polenini toplar.
- `geven`: Başlangıç ayı yok, yalnızca "Haziran sonuna kadar". Sıralı bazı geven türlerinin arıya zehirli olduğunu yazıyor.

### `ilac_urunleri.csv`
| Sütun | Anlamı |
|---|---|
| `code` | Ürün kodu. |
| `ticari_ad` | HBS'deki ad. |
| `etken_madde` | Etken madde ve şerit başına miktar. |
| `firma` | Pazarlama izni sahibi. |
| `tr_izin_no` | Pazarlama izni numarası (ÜÖÖ bölüm 8). |
| `tr_izin_tarihi` | İznin ilk verilme ya da yenilenme tarihi, `YYYY-AA-GG` (ÜÖÖ bölüm 9). |
| `uygulama_sekli` | Şerit, tütsü kağıdı vb. |
| `doz_metni` | Etiketteki doz, kendi kısa cümlelerimizle. |
| `tedavi_suresi_gun` | Şeridin kovanda kalma süresi (gün). Etiket "4-6 hafta" diyorsa `28-42`. |
| `min_dis_sicaklik_c`, `max_dis_sicaklik_c` | Etiketteki dış sıcaklık sınırı. HBS'deki ürün özetlerinin hiçbirinde yok. |
| `ballikla_kullanilir` | `evet`, `hayir`, `etikete_bagli`. `hayir`: etiket bal akımında ya da ballık takılıyken kullanımı yasaklıyor. |
| `bal_akimindan_once_bitir_gun` | Tedavinin akımdan kaç gün önce bitmesi gerektiği. Hiçbir etiket bunu bu biçimde yazmıyor; hepsi boş, zamanlama `arinma_notu` içinde. |
| `arinma_suresi_gun` | Bal için arınma süresi (gün). Etiket gün vermiyorsa boş. |
| `arinma_notu` | Arınma ve zamanlama ile ilgili etiket koşulları, kendi kısa cümlelerimizle. |
| `recete_gerekli` | `evet` yalnızca belgede "veteriner hekim reçetesiyle satılır" yazıyorsa. Boş: belgede yazmıyor. |
| `kaynak`, `durum` | Yukarıya bakın. |

HBS'de "Hedef Türler: Arı" filtresiyle 11 ürün çıktı; hepsi varroa ilacı (amitraz, flumetrin ya da kumafos). Oksalik asit, formik asit ya da timol içeren ruhsatlı bir ürün listede yok. Yedi ürünün özeti (ÜÖÖ) HBS'den indirilip okundu ve bu satırlar `kaynakta_dogrulandi`. Rulamit, Vamitrat-Va ve Varroset için HBS'de özet yok; yalnızca listede görünen alanlar dolduruldu. Rulamit-Va'nın değerleri önceki araştırmada vetrehberi.com kopyasından alındı (`ikincil_kaynak`).

Araştırma notundaki **Fluvar** HBS'nin arı listesinde yok, tabloya alınmadı.

## Kaynaklar

| Kısa ad | Kaynak | Bağlantı | Bu derlemede |
|---|---|---|---|
| HBS-2026 | Tarım ve Orman Bakanlığı HBS, Ruhsatlı Veteriner İlaçları, "Hedef Türler: Arı" (6 Aralık 2026'da arandı) | https://hbs.tarbil.gov.tr/Receipt/SearchProduct | Açıldı (tarayıcıyla) |
| HBS-UOO-BAYVAROL | Bayvarol ÜÖÖ (son düzenleme 16.07.2021) | https://hbs.tarbil.gov.tr/Receipt/DownloadPdfFromDatabase?urunId=9b75cf2d-8663-4bd2-9673-c3685535ac76&dosyaAdi=%20Bayvarol-uoo-16-07-2021.pdf | Okundu |
| HBS-UOO-BEERAZ | Beeraz ÜÖÖ ve prospektüs (metin değişikliği 18.11.2026) | https://hbs.tarbil.gov.tr/Receipt/DownloadPdfFromDatabase?urunId=92f8a415-0cc6-495f-b9dc-891faa3a7b35&dosyaAdi=%20Beeraz.pdf | Okundu |
| HBS-UOO-BEEVARFLU | Beevarflu ÜÖÖ ve prospektüs | https://hbs.tarbil.gov.tr/Receipt/DownloadPdfFromDatabase?urunId=580dee84-dfae-4eac-b042-77d63f318783&dosyaAdi=%20Beevarflu.pdf | Okundu |
| HBS-UOO-CHECKMITE | CheckMite ÜÖÖ | https://hbs.tarbil.gov.tr/Receipt/DownloadPdfFromDatabase?urunId=2adb422f-a88d-4a2b-bc67-11a543cec0fb&dosyaAdi=%20Checkmite.pdf | Okundu |
| HBS-UOO-FUMBEE | Fumbee ÜÖÖ | https://hbs.tarbil.gov.tr/Receipt/DownloadPdfFromDatabase?urunId=fd4058a6-815f-4d96-99db-91ce24c007e0&dosyaAdi=%20Fumbee.pdf | Okundu |
| HBS-UOO-POLYVAR | PolyVar Yellow ÜÖÖ | https://hbs.tarbil.gov.tr/Receipt/DownloadPdfFromDatabase?urunId=57ed032d-da25-4421-b63b-662a008269dc&dosyaAdi=%20Polyvar%20Yellov.pdf | Okundu |
| HBS-UOO-VARODUR | Varodur ÜÖÖ | https://hbs.tarbil.gov.tr/Receipt/DownloadPdfFromDatabase?urunId=42175718-1037-404c-bdea-d95ee4c5122a&dosyaAdi=%20Varodur%20.pdf | Okundu |
| VETREHBERI | vetrehberi.com Rulamit-VA prospektüs kopyası | https://vetrehberi.com/rulamit-va | Bu kez açılamadı (sertifika hatası); değerler 4 Aralık araştırmasından |
| SIRALI | Sıralı R., "Türkiye'nin Önemli Bal Üretim Bölgeleri", Arıcılık Araştırma Enstitüsü (Ordu) yayını, s. 16–20 | https://www.beestudies.org/uploads/pdf_187.pdf | Okundu |
| AU-CAPAR | Çapar Akyüz H., "Bal mevsimi, sonbahar dönemi ve kışlatma çalışmaları", Ankara Üniv. açık ders notu | https://acikders.ankara.edu.tr/pluginfile.php/216858/mod_resource/content/1/9.%20Bal%20mevsimi%2C%20sonbahar%20d%C3%B6nemi%20ve%20k%C4%B1%C5%9Flatma%20%C3%A7al%C4%B1%C5%9Fmalar%C4%B1.pdf | Okundu |
| UGURLUTEPE | Uğurlutepe E., "Bir Arıcılık Sezonunda Koloni Yönetimi", Ahi Evran Üniv. | https://ziraat.ahievran.edu.tr/uploads/6545/BIR_ARICILIK_SEZONUNDA_KOLONI_YONETIMI_-_Emre_UGURLUTEPE.pdf | Okundu |
| HAYGEM-2023 | Bakanlık HAYGEM, "Arıcılıkta Sonbahar Bakımı" (10.09.2023) | https://www.tarimorman.gov.tr/HAYGEM/Haber/239/Aricilikta-Sonbahar-Bakimi | Okundu |
| MGM-KOPPEN-2023 | MGM, "Köppen İklim Sınıflandırmasına Göre Türkiye İklimi" (Ocak 2023, 254 istasyon, 1991–2020) | https://www.mgm.gov.tr/files/iklim/iklim_siniflandirmalari/koppen.pdf | Okundu |
| WIKI-ILLER | Vikipedi, "Türkiye'nin illeri" (bölge sütunu) | https://tr.wikipedia.org/wiki/Türkiye'nin_illeri | Okundu (ikincil) |
| WIKI-IBBS | Vikipedi, "Türkiye'nin İBBS'si" (TR8, TR9) | https://tr.wikipedia.org/wiki/Türkiye'nin_İBBS'si | Okundu (ikincil) |

Telif: Tablolarda kaynak metni kopyalanmadı; yalnızca olgular kendi kısa cümlelerimizle yazıldı. Honey Bee Health Coalition rehberi (CC BY-NC-ND) bu tablolarda kullanılmadı.

### Bu derlemede yine açılamayan kaynaklar
- **Ordu Arıcılık Araştırma Enstitüsü PDF'leri** ("İl İlçe Çiçeklenme Dönemi", "Arı Hastalıkları", "Sonbahar Bakım Beslemesi ve Kışlatma 2025" ve diğerleri). Liste sayfaları açılıyor (https://arastirma.tarimorman.gov.tr/aricilik/Menu/91/Enstitu-Aricilik-Kitapciklari, https://arastirma.tarimorman.gov.tr/aricilik/Menu/100/Lifletler), ama PDF bağlantıları gerçek tarayıcıda da **401** veriyor; sunucu kullanıcı adı ve parola istiyor. Arama motorundaki eski `/Belgeler/` adresi 404. Belgeler herkese açık değil; Enstitü'den istenmeli.
- **HBS'de Rulamit, Rulamit-Va, Vamitrat-Va ve Varroset** için ÜÖÖ belgesi yüklenmemiş.
- **vetrehberi.com**: sertifika hatası nedeniyle açılmadı.
- MGM il istatistik sayfalarında don tarihi satırı yok; `tipik_son_don_ayi` için kaynak bulunamadı.

## Eksikler (Faruk, Enstitü ya da veteriner)

1. **Enstitü'den "İl İlçe Çiçeklenme Dönemi" kitapçığı** (Faruk yazışmalı). İl/ilçe bazında aylar burada; gelince `nektar_akislari.csv` ve profillerdeki `ana_akim_aylari` buna göre yeniden yazılmalı. Akasya, lavanta, kolza, adaçayı, nane, limon, hayıt ve kır çiçekleri için ay yok. Lavanta hiçbir açılan kaynakta geçmediği için tabloya girmedi.
2. **Profil ayları** (Enstitü ya da bölge il müdürlükleri): bölgeye göre kritik ilkbahar, ilk denetim, sonbahar bakımı ve kışlatma ayları; tipik son don ayı (MGM'den don istatistiği istenebilir). İç Ege, iç Akdeniz, İç Anadolu, Doğu ve Güneydoğu Anadolu'nun ana akım ayları yok. Ege kıyı/iç ve Akdeniz kıyı/iç ayrı profil olmalı mı?
3. **Veteriner onayı (ilaç tablosu):**
   - Rulamit, Vamitrat-Va ve Varroset prospektüsleri; Rulamit-Va'nın güncel prospektüsü ve izin numarası.
   - Beeraz etiketi hem "akımdan 4-6 hafta önce uygula" hem "bal tutumuna 6 hafta kala uygulama" diyor; uygulama hangi kuralı kullanmalı?
   - Arınma günü yazmayan etiketler (Beeraz, Fumbee) ve "tedaviden sonra ilkbahara kadar arı ürünü üretilmez" koşulu uygulamada nasıl modellenecek?
   - Etiketlerde sıcaklık sınırı yok; hava uyarıları için eşik gerekiyor mu?
   - Reçete durumu yalnızca Beeraz, Beevarflu (ve ikincil kopyaya göre Rulamit-Va) için yazılı.
   - Türkiye'de ruhsatlı oksalik asit, formik asit ya da timol ürünü gerçekten yok mu?
4. **İl eşleşmesi**: İstanbul, Bolu, Düzce, Bayburt ve Tokat'ın profili uzmana sorulmalı. İlçe düzeyinde profil gerekecek mi (ör. Doğu Karadeniz kıyı ile yayla)?
5. **Bilimsel adlar** ziraat mühendisine kontrol ettirilmeli; Sıralı'daki "Çoruh" ifadesinin hangi ile denk geldiği netleştirilmeli.
6. **Lisans**: Enstitü ve MGM verisinin uygulamada kullanımı için yazılı izin.
