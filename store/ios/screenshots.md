# Ekran görüntüleri listesi (iOS; Android de aynı sahneleri kullanır)

Ekran görüntüleri cihaz ya da simülatör gerektirir; bu PR'da çekilmedi, yalnızca liste var. Çekim için production derlemesi (`(Dev)`/`(Test)` eki olmadan) ve gerçek görünümlü örnek veri kullanılır. Gerçek kullanıcı verisi (prod) kullanılmaz (`docs/SECURITY.md` §4); örnek veri yerel ya da dev Supabase'de hazırlanır.

## Boyutlar
- iPhone 6,9" (1320 × 2868, dikey) zorunlu set; Apple küçük ekranlar için bunu ölçekler. Uygulama yalnızca dikey (`orientation: 'portrait'`) ve iPad'i desteklemiyor (`supportsTablet: false`), iPad seti gerekmez.
- 3–10 görüntü. Önerilen: aşağıdaki ilk 6, en fazla 8.

## Örnek veri
- İşletme: "Yayla Arıcılık" gibi uydurma bir ad (gerçek bir işletme adı değil).
- 2 arılık (biri konumlu, iklim bölgesi seçili), toplam ~24 kovan; birkaç kovan "dikkat" durumunda.
- Her kovanda 2–3 denetim, bir ilaçlama (arınma süresi süren), bir besleme, bir bal sağımı; bir kraliçe geçmişi.
- Saat 09:41, tam pil, sinyal açık; senkron şeridi "senkron tamam" durumunda (çevrimdışı görüntüsü hariç).

## Sahneler (sırayla)

| # | Ekran | Rota | Görselde vurgulanacak | Üst yazı taslağı (görselin üstüne, isteğe bağlı) |
|---|---|---|---|---|
| 1 | Kovan detayı | `hives/[id]` | Özet, hızlı işlemler, zaman çizelgesi | "Her kovanın bütün geçmişi tek ekranda" |
| 2 | Toplu denetim oturumu | `inspections/session` | Kovandan kovana geçiş, büyük düğmeler | "Arılıkta kovandan kovana hızlı denetim" |
| 3 | Kovan listesi | `hives/index` | Arama, durum filtresi, toplu seçim | "Kovanlarını bul, süz, toplu güncelle" |
| 4 | Arılık özet paneli | `apiaries/[id]` (özet) | İstatistik ve uyarılar. **Hava kartı yer tutucusu ("yakında") görünüyorsa kadraja alınmaz** ya da bu sahne hava kartı gelene kadar atlanır | "Arılığın durumu bir bakışta" |
| 5 | İlaçlama kaydı | `treatments/new` | Arınma süresi alanı | "İlaçlama ve arınma süresi takibi" |
| 6 | QR etiket ve tarayıcı | `hives/qr-print` ya da `scanner` | Etiket sayfası ya da okutma anı | "QR etiketi okut, kovan açılsın" |
| 7 | Çevrimdışı şerit | herhangi bir sekme, uçak modu | Sekme başlığındaki çevrimdışı şeridi | "İnternet yokken de kaydet" |
| 8 | Kraliçe ekranı | kovanın kraliçe ekranı | Renk diski, yaş, geçmiş | "Kraliçenin yaşı ve geçmişi" |

Çekilmeyecekler: Ana Sayfa (şimdilik iskelet), giriş ekranları, hesap silme. Takvim, hava ve Pro ekranları **yok**; olmayan bir ekranın görüntüsü ya da tasarım çizimi kullanılmaz (Apple 2.3.3, Google meta veri politikası).

## Üst yazılar
Üst yazı eklenecekse renk ve yazı tipi `src/theme/*` ile aynı olur (bal sarısı/kestane, IBM Plex Sans). Metinler 2–6 kelime, Türkçe. Tasarım kaynağı `docs/tasarim/MOBILE-DESIGN.md`.

## İsteğe bağlı: uygulama önizleme videosu
15–30 sn: toplu denetimde üç kovan, kayıt, çevrimdışı şerit, bağlantı gelince senkron. Cihazda ekran kaydıyla; yine yalnızca var olan ekranlar.
