# Google Play: mağaza girişi ve uygulama içeriği formları (Türkçe)

Taslak, 2026-12-25. Dayanak ve "yalnızca var olanı anlat" kuralı için `../README.md`. Veri güvenliği formu ayrı dosyada: `data-safety.md`.

## Ana mağaza girişi

### Uygulama adı (en çok 30)
```
Arıcı Kovan Takip
```
17 karakter.

### Kısa açıklama (en çok 80)
```
Kovan, kraliçe, denetim ve bal kayıtların sahada, internet olmadan da elinde.
```
77 karakter.

### Tam açıklama (en çok 4000)
App Store açıklamasıyla aynı metin: `../ios/metadata.tr.md` → "Açıklama". Play'de madde işareti (•) ve büyük harfli başlıklar düzgün görünür; ayrıca değişiklik gerekmez. Play, açıklamada "en iyi", "1 numara", fiyat ya da indirim ifadesi ve başka uygulamaların adını yasaklar; metinde yok.

İki mağaza aynı metni kullandığı için açıklama yalnızca `../ios/metadata.tr.md`'de güncellenir.

### Diğer alanlar

| Alan | Taslak | Dayanak / not |
|---|---|---|
| Uygulama mı oyun mu | Uygulama | – |
| Kategori | Verimlilik | iOS ile aynı gerekçe; seçenek: İş |
| Etiketler | En çok 5, panelde listeden: ör. "Not alma", "Verimlilik" | Panelde mevcut listeye bakılmalı |
| Ücretli / ücretsiz | ⟨BOŞLUK: K1⟩ | Play'de ücretsiz yayımlanan uygulama sonradan ücretliye çevrilemez; uygulama içi abonelik ise sonradan eklenebilir |
| İletişim e-postası | ⟨BOŞLUK: K2⟩ | Zorunlu |
| Web sitesi | ⟨BOŞLUK: K2⟩ | İsteğe bağlı |
| Gizlilik politikası URL'si | ⟨BOŞLUK: K4, T6.4⟩ | Zorunlu |
| Geliştirici adı / hesap türü | ⟨BOŞLUK: K2⟩ | Kişisel hesapta yeni geliştiriciler için üretime çıkmadan önce kapalı test şartı var; T7.6 (kapalı beta) bunu karşılar. Güncel sayıyı ve süreyi Play Console söyler |

## Uygulama içeriği (Policy → App content)

### Reklamlar
**Hayır, reklam içermiyor.** Dayanak: `package.json`'da reklam SDK'sı yok.

### Uygulama erişimi (App access)
**Bazı işlevler kısıtlı**: uygulama giriş ister. ⟨BOŞLUK: inceleme hesabı⟩ Giriş e-postaya gelen 6 haneli kodla; inceleme ekibinin koda ulaşma yolu `../ios/metadata.tr.md` → "İnceleme notu"ndaki seçeneklerden biriyle çözülür. Talimat metni oradaki notla aynı.

### İçerik derecelendirmesi (IARC anketi)
Kategori: "Yardımcı program, verimlilik, iletişim veya diğer". Bütün sorulara **Hayır**:
- Şiddet, cinsellik, küfür, uyuşturucu/alkol/tütün, kumar: yok.
- Kullanıcılar arası iletişim ya da içerik paylaşımı: **yok**. Kayıtlar yalnızca sahibine görünür (RLS, `docs/SECURITY.md` §2). İçerik geri bildirimi (`../README.md` #6) yalnızca geliştiriciye gider.
- Kullanıcının konumunu başka kullanıcılarla paylaşma: **yok**.
- Dijital satın alma: bugün **yok** (T6.1–T6.3 gelince "Evet" olur ve anket yeniden doldurulur).
Beklenen sonuç: herkes için (PEGI 3 / ESRB Everyone / Genel İzleyici).

### Hedef kitle ve içerik
- Hedef yaş grubu: **18 ve üstü**. Arıcılık işletmesi kaydı yetişkin kullanıcıya yöneliktir (`docs/PRODUCT.md`: orta yaş ve üstü arıcı).
- Çocuklara hitap ediyor mu: **Hayır.** Uygulama "Aileler" programına katılmaz.

### Veri güvenliği
`data-safety.md`.

### Hesap silme
- Uygulama içinde: **Var**, Ayarlar → Hesabı sil (`app/settings/delete-account.tsx`, T6.5).
- Uygulama dışından silme isteği için web adresi: ⟨BOŞLUK: web sayfası⟩ Play bu bağlantıyı zorunlu kılar. Sayfada en az şunlar yazar: uygulamanın ve geliştiricinin adı, silme isteğinin nasıl yapılacağı, hangi verinin silindiği ve tutulan bir şey varsa ne kadar süre tutulduğu (Sentry hata kayıtları: hesaba bağlı değil, Sentry saklama süresiyle düşer).
- Hesabı silmeden yalnızca bazı verileri silme isteği: **Hayır** (isteğe bağlı alan). Repository'lerde kayıt silme yok (2026-12-25, `src/data/repositories/*`); kayıt silme eklenirse "Evet" yapılır.

### Haber uygulaması, COVID-19, devlet uygulaması, finans, sağlık
Hepsi **Hayır**.

### Konum izni (Play'in ön plan konum beyanı)
Yalnızca ön planda konum (`ACCESS_FINE_LOCATION`/`ACCESS_COARSE_LOCATION`, arka plan yok: `isAndroidBackgroundLocationEnabled: false`). Arka plan konumu beyan formu **gerekmez**.

### Hassas izinler
- `RECORD_AUDIO`: sesli not (konuşma tanıma); ses saklanmaz, gönderilmez.
- `CAMERA`: QR okuma; görüntü saklanmaz.
- `POST_NOTIFICATIONS`: ilk açılışta açıklamasıyla istenir (T1.8).
- Arka plan görevi (`expo-background-task`): kullanıcı izni gerektirmez; periyodik senkron.
Derlemeden sonra `AndroidManifest.xml`'deki izin listesi Play Console'daki "izinler" sekmesiyle karşılaştırılır; listede beklenmeyen bir izin varsa (bir paketin eklediği) yayından önce ayıklanır. Cihaz/derleme gerektirir.
