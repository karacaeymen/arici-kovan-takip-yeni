# Hava sağlayıcısı kapalı

Arılıkların hava tahmini gelmiyor. `weather-forecast` fonksiyonu tahmini Open-Meteo'dan alır (`WEATHER_PROVIDER`, varsayılan `open-meteo`) ve ortak `weather_cache` tablosunda `WEATHER_CACHE_TTL_MINUTES` (varsayılan 60) süre saklar (`supabase/functions/weather-forecast/`). Sağlayıcı kapalıyken:
- Önbellekte eski kayıt varsa onu `stale: true` ile döner; kullanıcı eski tahmini görür.
- Yoksa 503 `weather_unavailable` döner. Telefon kendi önbelleğindeki tahmini gösterir ya da tahmin alanı boş kalır (`src/services/weather/ClientWeatherService.ts`).

Hava durumu takvim önerilerinde bir sinyal olarak kullanılır; gelmemesi kayıt tutmayı engellemez. Bu yüzden genellikle "günlük özet" seviyesinde bir olaydır.

## Belirtiler
- **Supabase log'u:** `weather_provider_failed` (`provider`, `hasStaleCache`, `error`). Alarm A9: `hasStaleCache` false olanlar sayılır.
- **Sentry:** `feature:weather`, `operation:refresh`, `Sunucu hatası (503)`.
- `weather_cache_read_failed` / `weather_cache_write_failed`: sağlayıcı çalışıyor ama önbellek tablosu okunamıyor/yazılamıyor; her istek sağlayıcıya gider (kota riski). `weather_cache_payload_invalid`: önbellekteki kayıt şemaya uymuyor, yok sayılıyor (genelde sağlayıcı ya da şema değişikliği sonrası, kendiliğinden düzelir).

## İlk 15 dakika
1. `weather_provider_failed` satırındaki `error.message`'a bak: zaman aşımı/bağlantı mı, HTTP 429 (kota) mı, 4xx mı, yanıt şeması mı?
2. Open-Meteo'nun durum sayfasına ya da duyurularına bak. Tarayıcıdan basit bir tahmin isteği at (kendi örnek koordinatınla, bir arılığın konumuyla değil).
3. 429/kota ise: ücretsiz kullanım sınırına takılmış olabiliriz. Kısa vadede `WEATHER_CACHE_TTL_MINUTES` artırılabilir (Supabase → Edge Functions → Secrets; en fazla 1440). Uzun vadede ticari kullanım koşulları ve ücretli plan kararı ayrı bir görev olur.
4. Şema hatasıysa (sağlayıcı yanıtı değişti): `providers/open-meteo.provider.ts` güncellenir, testi eklenir, normal yükleme yoluyla gider.
5. `weather_cache_*_failed` ise: [edge-function-hatasi.md](edge-function-hatasi.md) §health ile veritabanına bak.

## Kapanış
- Yeni `weather_provider_failed` yok, bir arılığın tahmini telefonda "güncel" görünüyor.
- Sağlayıcı uzun süre kapalı kaldıysa ikinci bir sağlayıcı eklemek düşünülür: `weather-provider.ts`'e tek satırla eklenebilecek şekilde yazılmıştır.
