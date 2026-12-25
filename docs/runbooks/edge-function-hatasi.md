# Edge Function hatası

Bir Edge Function beklenmeyen bir hatayla 500 döndürüyor ya da veritabanına ulaşamıyor. Fonksiyonlar: `health`, `sync`, `reference-content`, `weather-forecast`, `push-tokens`, `content-feedback`, `delete-account`. Hepsi aynı router'ı kullanır (`supabase/functions/_shared/http/router.ts`): bilinen hatalar (`AppError`) 4xx JSON'a çevrilir ve log yazılmaz; diğer her şey `unhandled_error` log'u + 500 `internal_error` olur (`_shared/http/errors.ts`).

## Belirtiler
- **Supabase log'u:** `"level":"error"`, `"msg":"unhandled_error"`, `function` ve `route` alanları hangi uç nokta olduğunu söyler; `error.message` asıl hatadır. Alarm A7.
- **`health`:** 503 ve `"database":"error"`; log'da `health_degraded`. Alarm A8.
- **Sentry:** istemci tarafında ilgili özellik (ör. `feature:sync`, `feature:reference`, `feature:notifications`) `Sunucu hatası (500)` ile.

## `error.message`'a göre

| Mesaj | Fonksiyon | Anlamı |
|---|---|---|
| `sync_apply_changes başarısız: …`, `sync_changes_since başarısız: …` | `sync` | Senkron SQL fonksiyonu hata verdi; bkz. [senkron-hatasi.md](senkron-hatasi.md) |
| `reference_tables okunamadı`, `reference_table_content başarısız` | `reference-content` | Referans içerik okunamadı. Telefon önbellekteki içerikle çalışmaya devam eder |
| `register_push_token başarısız`, `push_tokens silinemedi` | `push-tokens` | Bildirim belirteci kaydedilemedi; uzak bildirim gitmez, uygulama çalışır |
| `content_feedback yazılamadı` | `content-feedback` | Geri bildirim sunucuya yazılamadı; telefonda kuyrukta bekler ve yeniden gönderilir |
| `Kullanıcı silinemedi` | `delete-account` | Auth kullanıcısı silinemedi; kullanıcı hesabının silindiğini sanabilir, **aynı gün** elle takip edilir |
| `apiaries okunamadı`, `weather_cache …` | `weather-forecast` | bkz. [hava-saglayicisi-kapali.md](hava-saglayicisi-kapali.md) |
| Ortam/yapılandırma doğrulama hatası (zod) | herhangi biri | Fonksiyonun ortam değişkeni eksik ya da hatalı (`_shared/config.ts`); Supabase → Edge Functions → Secrets |
| `Failed to fetch`, zaman aşımı | herhangi biri | Veritabanına ya da dış servise ağ sorunu; önce `health` |

`account_deletion_unauthorized` (warn) tek tük normaldir (süresi geçmiş oturumla deneme). Kısa sürede çok sayıda gelirse ekibe doğrudan haber verilir; ayrıntı herkese açık bir yere yazılmaz (docs/SECURITY.md §5).

## İlk 15 dakika
1. `health`'i çağır. 503 ise aşağıdaki §health'e geç.
2. Supabase → Logs → Edge Functions'ta `unhandled_error` ara; `function`, `route` ve `error.message`'ı not et. Aynı isteğin HTTP satırı için `execution_id` ile `function_edge_logs`'a bak.
3. Son "Deploy Supabase" koşusu olaydan hemen önceyse: değişikliği geri alan PR'ı aç, CI'dan geçir, merge et; dev otomatik, prod onayla yüklenir. Bekleyemeyecek kadar acilse Supabase → Edge Functions'ta fonksiyonun önceki sürümüne dönülebilir mi bak (panelde varsa); elle `functions deploy` yapılmaz.
4. Migration'la geldiyse: eski migration düzenlenmez; düzelten **yeni** bir migration yazılır.

## health
`health` yalnızca `health_ping` RPC'sini servis rolüyle çağırır. 503 demek, Edge Function çalışıyor ama veritabanı cevap vermiyor demektir.
1. Supabase durum sayfası (status.supabase.com) ve proje panelinde veritabanı durumu: duraklatılmış mı (Free planda uzun süre kullanılmayan proje duraklatılır), bakımda mı, disk/bağlantı sınırı dolu mu (Reports → Database).
2. `health` hiç cevap vermiyorsa (zaman aşımı, 5xx ama gövde yok) sorun Edge Function çalışma ortamındadır; durum sayfasına bak.
3. `health_ping` son migration'larda değiştiyse (silinmiş/yeniden adlandırılmış) yükleme sonrası sağlık kontrolü de kırmızı olur: [takilan-yukleme.md](takilan-yukleme.md).

## Kapanış
- `health` 200, 15 dakika boyunca yeni `unhandled_error` yok.
- Kök neden bir koddaysa onu yakalayan bir test eklenir (`supabase/functions/<ad>/tests/`).
