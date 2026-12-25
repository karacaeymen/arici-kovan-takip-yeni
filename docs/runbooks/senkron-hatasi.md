# Senkron hatası

Telefonlardaki kayıtlar sunucuya gitmiyor ya da sunucudan inmiyor. Veri kaybı **olmaz**: yazmalar önce telefondaki SQLite'a ve outbox'a girer, senkron başarısız olunca outbox'ta bekler ve üstel beklemeyle (2 sn, 4 sn, 8 sn… en fazla 5 dk) yeniden denenir (`src/services/sync/SyncCoordinator.ts`). Yani acil olan veri değil, kullanıcıların "Gönderilemedi" görmesidir.

## Belirtiler
- **Sentry:** `feature:sync`, `operation` = `sync` (sunucu 5xx/429 ya da bozuk yanıt), `push` (`SyncRejectedError`: sunucu bir kaydı kalıcı reddetti), `pull` (inen bir satır işlenemedi), `afterSync` (senkron sonrası referans içerik kontrolü). Alarm A3, A4.
- **Supabase:** `sync` fonksiyonunda `unhandled_error` ve mesajda `sync_apply_changes başarısız` ya da `sync_changes_since başarısız`; `function_edge_logs`'ta `/sync/push` veya `/sync/pull` için 500.
- **Kullanıcı:** Ayarlar → Senkron durumu "Gönderilemedi, birazdan tekrar denenecek"; ya da "Uygulamayı güncellemen gerekiyor".

## Hangisi?

| Gördüğün | Muhtemel neden | Ne yap |
|---|---|---|
| Çok kullanıcıda `operation:sync`, mesaj `Sunucu hatası (500)` | `sync` fonksiyonu ya da veritabanı | [edge-function-hatasi.md](edge-function-hatasi.md); önce `health`'e bak |
| `Sunucu hatası (429)` | Supabase sıklık sınırı / kota | Supabase → Reports ve fatura sayfasında kota; geçiciyse kendiliğinden düzelir |
| `Sunucu hatası (401)` değil ama kullanıcı "Oturum kapalı" görüyor | Oturum süresi doldu ya da kullanıcı silindi | Beklenen durum, Sentry'ye gitmez. Kullanıcı yeniden giriş yapar |
| Kullanıcılar "Güncelleme gerekli" görüyor | Sunucunun protokol sürümü istemciden yeni (426 `unsupported_protocol`) | Bilerek yapıldıysa mağaza sürümü yayında mı bak. Bilmeden olduysa son `sync` yüklemesini geri al (protokol sürümü `supabase/functions/sync/services/sync-protocol.ts` ve `src/data/api/sync.client.ts`'te aynı olmalı) |
| `invalid_response` | Sunucu yanıtı istemcinin beklediği şemaya uymuyor | Son `sync` yüklemesiyle istemci uyumsuz; geri al |
| `operation:push`, `SyncRejectedError … (invalid_row)` ya da `(forbidden)` | Tek bir kayıt veritabanı kısıtına ya da RLS'e takıldı; kayıt kuyruktan çıkarıldı | Tek tük ise kullanıcıya özgü veri sorunu; mesajdaki tablo ve kayıt kimliğiyle yerelde aynı durumu üret. Çoksa son migration'daki kısıtı/politikayı kontrol et |
| Kullanıcı "kaydım gitmiyor", Sentry boş | `missing_parent` ya da `clock_skew` (yeniden denenebilir; bildirilmez) | Telefonun saati 10 dakikadan fazla ileride mi? Saati düzeltince kendiliğinden gider |
| `operation:pull` | Sunucudan inen satır yerel şemaya yazılamadı | Yeni bir sunucu sütunu ya da tablo eski istemciyle uyumsuz olabilir; son migration'a bak |

## İlk 15 dakika
1. `health`'i çağır (README §2). 503 ise sorun veritabanı: [edge-function-hatasi.md](edge-function-hatasi.md) §health.
2. Supabase → Edge Functions → `sync` → Logs: son 1 saatte `unhandled_error` var mı, mesajı ne?
3. Son "Deploy Supabase" koşusunun saatine bak; olay ondan sonra başladıysa revert PR'ı aç ve onayla (README "Ortak adımlar").
4. Sentry'de etkilenen kullanıcı sayısına bak. Birkaç kişiyse ve tek bir `SyncRejectedError` ise acil değildir.

## Kapanış
- `sync` 5xx'ları durdu, Sentry'de yeni olay yok.
- Bir kullanıcının telefonunda Ayarlar → Senkron durumu "Şimdi senkronla" ile boş kuyruk görüldü.
- Kalıcı reddedilen kayıtlar telefondan silinmez ama sunucuya da gitmez: kaç kayıt etkilendiyse not edilir, gerekiyorsa ayrı bir görev açılır.
