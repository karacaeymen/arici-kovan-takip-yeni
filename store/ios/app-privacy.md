# App Store Connect: Uygulama Gizliliği (App Privacy) cevapları

Taslak, 2026-12-25. Her cevabın dayanağı `../README.md` → "Veri akışı envanteri" tablosundaki satır numarasıdır (#1…#11). Apple'ın tanımı: uygulamanın ya da içindeki üçüncü taraf hizmetin telefondan çıkarıp saklayabildiği veri "toplanan veri"dir; yalnızca telefonda işlenip dışarı gönderilmeyen veri toplanmış sayılmaz.

## 1. Veri topluyor musunuz?
**Evet.**

## 2. Toplanan veri türleri

| Apple kategorisi → türü | Toplanır | Kullanım amacı | Kimliğe bağlı | İzleme (tracking) | Dayanak |
|---|---|---|---|---|---|
| İletişim bilgisi → E-posta adresi | Evet | Uygulama işlevi | Evet | Hayır | #1 |
| Konum → Kesin konum | Evet | Uygulama işlevi | Evet | Hayır | #4. Telefondan alınan konum yuvarlanmadan saklanır; bu yüzden "yaklaşık" değil "kesin". İsteğe bağlı olması formda ayrıca sorulmaz |
| Kullanıcı içeriği → Diğer kullanıcı içeriği | Evet | Uygulama işlevi | Evet | Hayır | #3 (arılık, kovan, denetim… kayıtları ve notlar), #6 (içerik geri bildirimi) |
| Kullanıcı içeriği → Müşteri desteği | Hayır | – | – | – | Uygulama içinde destek formu yok. #6 bir destek talebi değil, içerik geri bildirimidir ("Diğer kullanıcı içeriği"nde) |
| Tanımlayıcılar → Kullanıcı kimliği | Evet | Uygulama işlevi | Evet | Hayır | #2 (Supabase kullanıcı UUID'si) |
| Tanımlayıcılar → Cihaz kimliği | Evet (temkinli) | Uygulama işlevi | Evet | Hayır | #7. Expo push belirteci bir cihaz/uygulama kimliğidir ve hesaba bağlı saklanır. Apple push belirtecini açıkça saymaz; beyan etmemek de savunulabilir, ama fazla beyan zarar vermez. Karar Eymen'in |
| Tanılama → Çökme verisi | Evet | Uygulama işlevi | Hayır | Hayır | #8 |
| Tanılama → Performans verisi | Evet | Uygulama işlevi | Hayır | Hayır | #8 (`tracesSampleRate`: prod'da örneklerin %10'u) |
| Tanılama → Diğer tanılama verisi | Hayır | – | – | – | #8'deki etiketler (`layer`/`feature`/`operation`) çökme verisinin parçası |

Sentry DSN verilmemiş bir derlemede #8 toplanmaz; mağaza derlemesinde DSN olacağı varsayıldı.

Sentry'nin "kimliğe bağlı değil" sayılması şu iki koşula dayanır: `sendDefaultPii: false` ve Sentry projesinde IP saklamanın kapalı olması (`../README.md` → Açık boşluklar). Kodda `Sentry.setUser` çağrısı yok.

## 3. Toplanmayan (formda işaretlenmeyen) türler ve neden

| Tür | Neden toplanmaz |
|---|---|
| Ad, telefon numarası, fiziksel adres | Sorulmaz. İşletme adı bir kişi adı değil, kayıt başlığıdır (#3'te) |
| Sağlık, finans, hassas bilgi, kişiler | Yok |
| Fotoğraf ya da video | Kamera yalnızca QR okur, görüntü saklanmaz (#10) |
| Ses verisi | Uygulama sesi kaydetmez ve göndermez. Konuşma tanımayı işletim sisteminin hizmeti yapar; uygulamaya yalnızca metin döner, o da not olarak #3'te (#9) |
| Tarama geçmişi, arama geçmişi | Uygulama içi arama telefonda yapılır, gönderilmez |
| Satın alma geçmişi | Bugün satın alma yok (K1, T6.1). Abonelik gelince **eklenir**: "Satın alma geçmişi, Uygulama işlevi, Kimliğe bağlı" (RevenueCat) |
| Ürün etkileşimi, reklam verisi | Analitik ve reklam SDK'sı yok |
| Reklam kimliği | Kullanılmaz; App Tracking Transparency istemi gerekmez |

## 4. Kullanım amaçları
Bütün türler için yalnızca **Uygulama işlevi** (App Functionality). Hiçbiri için Üçüncü taraf reklamı, Geliştiricinin reklam/pazarlaması, Analitik, Ürün kişiselleştirme ya da Diğer seçilmez.

- Analitik seçilmemesinin dayanağı: Sentry verisi yalnızca hata ayıklama ve kararlılık için kullanılır; kullanım istatistiği çıkarılmaz. Sentry'de "Session Replay" ya da kullanıcı davranış izleme açılırsa bu cevap yeniden düşünülür.
- #6 içerik geri bildirimi önerileri bölgeye göre düzeltmek içindir; ürün kişiselleştirme değil, içerik düzeltmesi olarak "Uygulama işlevi"nde tutuldu. Temkinli okumada "Ürün kişiselleştirme" de eklenebilir.

## 5. İzleme (Tracking)
**Hayır.** Veri başka şirketlerin verisiyle reklam ya da ölçüm için birleştirilmez, veri aracısıyla paylaşılmaz.

## 6. Kontrol listesi (göndermeden önce)
- [ ] Sentry projesinde IP saklama kapalı
- [ ] Gizlilik politikası URL'si girildi ve bu tabloyla aynı şeyi söylüyor ⟨BOŞLUK: K4, T6.4⟩
- [ ] Mağaza derlemesinde başka bir SDK eklenmedi (`package.json` yeniden okundu)
- [ ] Abonelik (T6.1–T6.3), hava uyarısı push'u (T5.6) `main`'e girdiyse §2 ve §3 yeniden okundu
