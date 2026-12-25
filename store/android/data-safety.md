# Play Console: Veri güvenliği (Data safety) cevapları

Taslak, 2026-12-25. Her cevabın dayanağı `../README.md` → "Veri akışı envanteri" satır numarasıdır (#1…#11). Google'ın tanımları:
- **Toplama:** veri uygulamadan telefon dışına aktarılıyorsa toplanmıştır. Yalnızca telefonda işlenen ya da telefonda işlenip aktarılmayan veri toplanmış sayılmaz.
- **Paylaşma:** veri üçüncü tarafa aktarılıyorsa paylaşılmıştır; **ama** geliştirici adına veri işleyen hizmet sağlayıcıya (Supabase, Sentry, Expo push, Open-Meteo) aktarım paylaşma sayılmaz.

## 1. Genel sorular

| Soru | Cevap | Dayanak |
|---|---|---|
| Uygulama, zorunlu veri türlerinden herhangi birini topluyor ya da paylaşıyor mu? | **Evet** | §2 |
| Toplanan bütün kullanıcı verisi aktarımda şifreleniyor mu? | **Evet** | Bütün çağrılar HTTPS (Supabase, Sentry, Expo push; Open-Meteo'ya sunucudan HTTPS) |
| Kullanıcılara verilerinin silinmesini isteyebilecekleri bir yol sunuyor musunuz? | **Evet** | Uygulama içi silme (T6.5). Web adresi ⟨BOŞLUK⟩: `listing.tr.md` → "Hesap silme" |
| Uygulama bağımsız güvenlik incelemesinden geçti mi? (isteğe bağlı rozet) | Hayır | – |

## 2. Veri türleri

Her satırda Play'in sorduğu dört şey: toplanıyor mu, paylaşılıyor mu, geçici mi işleniyor, zorunlu mu (kullanıcı seçebilir mi), amaç.

| Play kategorisi → türü | Toplanır | Paylaşılır | Geçici işleme | Zorunlu / isteğe bağlı | Amaç | Dayanak |
|---|---|---|---|---|---|---|
| Kişisel bilgi → E-posta adresi | Evet | Hayır | Hayır | Zorunlu | Uygulama işlevi, Hesap yönetimi | #1 |
| Kişisel bilgi → Kullanıcı kimlikleri | Evet | Hayır | Hayır | Zorunlu | Uygulama işlevi, Hesap yönetimi | #2 |
| Konum → Kesin konum | Evet | Hayır | Hayır | **İsteğe bağlı** | Uygulama işlevi | #4. Konum boş bırakılabilir ya da elle girilebilir. Open-Meteo'ya giden 0,1°'lik nokta (#5) hizmet sağlayıcıya aktarım, kimlik içermez; paylaşma sayılmaz |
| Konum → Yaklaşık konum | Hayır | – | – | – | – | Ayrıca yaklaşık konum toplanmaz; #5 yalnızca sunucudan hizmet sağlayıcıya gider. Sentry IP saklaması kapalı olmalı (`../README.md` → Açık boşluklar) |
| Uygulama etkinliği → Diğer kullanıcı tarafından oluşturulan içerik | Evet | Hayır | Hayır | Zorunlu | Uygulama işlevi | #3 (kayıtlar, notlar). Uygulamanın işi bu kayıtlar; kullanıcı kapatamaz |
| Uygulama etkinliği → (içerik geri bildirimi) | Yukarıdaki satırın içinde | Hayır | Hayır | İsteğe bağlı | Uygulama işlevi | #6. Play aynı türü bir kez sorar; "zorunlu" cevabı #3 için verilir, #6'nın isteğe bağlı olması açıklamaya yazılmaz |
| Uygulama bilgileri ve performans → Kilitlenme günlükleri | Evet | Hayır | Hayır | Zorunlu | Analiz değil: **Uygulama işlevi** | #8 |
| Uygulama bilgileri ve performans → Teşhis | Evet | Hayır | Hayır | Zorunlu | Uygulama işlevi | #8 (performans izleri, cihaz ve işletim sistemi sürümü) |
| Cihaz veya diğer kimlikler | Evet (temkinli) | Hayır | Hayır | İsteğe bağlı | Uygulama işlevi | #7. Expo push belirteci; bildirim izni verilmezse alınmaz. iOS formundaki "Cihaz kimliği" kararıyla aynı tutulur |

Amaç notu: Play'in "Analiz" amacı uygulamanın nasıl kullanıldığını ölçmektir. Sentry yalnızca hata ve kararlılık için kullanıldığından "Uygulama işlevi" seçildi. Temkinli okumada kilitlenme günlükleri ve teşhis için "Analiz" de işaretlenebilir; zarar vermez. Karar Eymen'in.

## 3. Toplanmayan türler ve neden

| Tür | Neden |
|---|---|
| Ad, adres, telefon numarası, ırk, din, cinsel yönelim, siyasi görüş | Sorulmaz. Telefonla giriş kaldırıldı (`TODO.md` Güncel Durum, 2026-12-07) |
| Finansal bilgi, satın alma geçmişi | Bugün satın alma yok (K1). Abonelik (T6.1) gelince **eklenir**: "Satın alma geçmişi, Uygulama işlevi" |
| Sağlık ve fitness | Yok |
| Mesajlar (e-posta, SMS, uygulama içi mesaj) | Yok. Giriş kodu e-postası uygulamanın gönderdiği bir mesajdır, kullanıcının mesajı toplanmaz |
| Fotoğraflar ve videolar | Kamera yalnızca QR okur (#10) |
| Ses dosyaları, ses kayıtları | Uygulama sesi kaydetmez ve aktarmaz; tanımayı telefonun konuşma hizmeti yapar (#9). Google'ın konuşma hizmetinin kendi işlediği veri, bu uygulamanın beyanı değildir |
| Dosyalar ve dokümanlar | CSV/PDF telefonda üretilir; kullanıcı kendi seçtiği uygulamayla paylaşır, uygulama aktarmaz (#11) |
| Takvim, kişiler | Yok |
| Web tarama geçmişi, uygulama etkileşimleri, uygulama içi arama geçmişi, yüklü uygulamalar | Analitik SDK'sı yok; arama telefonda |

## 4. Kontrol listesi (göndermeden önce)
- [ ] Sentry projesinde IP saklama kapalı
- [ ] Gizlilik politikası (T6.4) bu tabloyla aynı şeyi söylüyor ⟨BOŞLUK: K4⟩
- [ ] Hesap silme web adresi hazır ⟨BOŞLUK⟩
- [ ] Derlemedeki SDK listesi (`package.json`) yeniden okundu; Play Console "SDK Index" uyarısı yok
- [ ] Abonelik (RevenueCat, T6.1) ya da hava uyarısı push'u (T5.6) `main`'e girdiyse §2 ve §3 yeniden okundu
- [ ] iOS formundaki (`../ios/app-privacy.md`) cevaplarla çelişki yok
