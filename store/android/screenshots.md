# Google Play: ekran görüntüleri ve grafikler

Sahneler, sıra, örnek veri ve "olmayan ekran gösterilmez" kuralı `../ios/screenshots.md` ile aynıdır; burada yalnızca Play'e özgü olanlar var. Cihaz gerektirdiği için bu PR'da çekilmedi.

| Öğe | Gereksinim | Not |
|---|---|---|
| Telefon ekran görüntüleri | 2–8 adet, dikey; kenarlar 320–3840 px, uzun kenar kısa kenarın 2 katını geçmez. Öneri: 9:16 ve en az 1080 × 1920 (Play önerilerinde öne çıkma için) | Android cihazda ya da emülatörde production derlemesiyle. Durum çubuğu temiz (bildirim simgesi yok) |
| Uygulama simgesi | 512 × 512 PNG, 32 bit | ⟨BOŞLUK: uygulama simgesi⟩ Repoda simge dosyası yok, `app.config.ts`'te `icon` tanımlı değil (2026-12-25). Simge tasarlanınca 1024 × 1024 kaynaktan üretilir |
| Öne çıkan grafik (feature graphic) | 1024 × 500 PNG/JPG, zorunlu | Tasarım işi: petek zemin, logo, ad. Üzerine fiyat ya da "1 numara" gibi ifade yazılmaz |
| Tablet ekran görüntüleri | Gerekmez | Uygulama tablet için düzenlenmedi |
| Tanıtım videosu (YouTube) | İsteğe bağlı | `../ios/screenshots.md` → önizleme videosu ile aynı içerik |
