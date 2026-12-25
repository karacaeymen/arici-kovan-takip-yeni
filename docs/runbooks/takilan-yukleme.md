# Takılan dev/prod yüklemesi

`main`'e gelen her `supabase/**` değişikliği GitHub Actions'taki **Deploy Supabase** işiyle (`.github/workflows/deploy-functions.yml`) önce dev'e, sonra `prod` ortamındaki onaydan sonra prod'a yüklenir. Her iki aşama: `supabase link` → `db push` (migration'lar) → `functions deploy` → `health`'e `curl --fail --retry 5`. Aynı anda tek yükleme çalışır (`concurrency: deploy-supabase`, iptal yok); sıradakiler bekler.

> Elle `supabase db push --linked` ya da `functions deploy` yapılmaz (docs/SECURITY.md §4). Düzeltme her zaman yeni bir PR'la gelir ve bu işten geçer.

## Belirtiler
- GitHub → Actions → Deploy Supabase: kırmızı iş ya da sarı (bekleyen) iş. Alarm A10.
- Sonraki yüklemeler "Waiting for a previous run" diye bekliyor: önceki koşu (çoğu zaman `prod` onayı) bitmemiş.

## Hangisi?

| Gördüğün | Muhtemel neden | Ne yap |
|---|---|---|
| `prod` işi "Waiting for review" | Onay verilmedi | Değişikliği dev'de denedikten sonra Actions → koşu → "Review deployments" → onayla ya da reddet. Reddetmek sıradaki koşuların önünü açar |
| `supabase link` adımı kırmızı, kimlik/parola hatası | `SUPABASE_ACCESS_TOKEN` süresi doldu ya da `SUPABASE_DB_PASSWORD` değişti | Değer panelden yenilenir ve GitHub'da ilgili yere (Actions secret ya da `dev`/`prod` Environment secret) girilir. Değer hiçbir yere yazılmaz |
| `db push` kırmızı | Migration uzak veritabanında hata verdi (çakışan nesne, kısıt, sıra) | Log'daki SQL hatasını oku. Yerelde `npm run db:reset` aynı hatayı veriyor mu? Eski migration düzenlenmez; düzelten yeni migration yazılır. Migration yarıda kaldıysa: Supabase → Database → Migrations'ta hangisinin uygulandığına bak |
| `db push` "remote migration versions not found in local" | Uzakta repoda olmayan bir migration var (biri panelden ya da elle uyguladı) | Ne olduğunu panelden öğren; ekiple konuşmadan `migration repair` çalıştırma |
| `functions deploy` kırmızı, paket/import hatası | `deno.json` import map'i ya da bağımlılık çözülemedi (bkz. `TODO.md` T0.6, "hono" hatası) | Yerelde `npm run test:functions` ve `npm run functions:serve` aynı hatayı veriyor mu? `config.toml`'da fonksiyonun `import_map` satırı var mı? |
| "Sağlık kontrolü" kırmızı | Yükleme bitti ama `health` 200 vermiyor | Yeni kod çalışıyor ama veritabanı ya da `health_ping` bozuk: [edge-function-hatasi.md](edge-function-hatasi.md) §health. Dev'de olduysa prod onayı **verilmez** |
| İş saatlerce sarı, adım ilerlemiyor | GitHub Actions ya da Supabase tarafında kesinti | githubstatus.com ve status.supabase.com; koşuyu iptal edip "Re-run jobs" |

## İlk 15 dakika
1. Hangi aşama (dev mi prod mu), hangi adım? Dev kırmızıysa prod hiç başlamaz; prod'daki kullanıcılar etkilenmez.
2. Prod `db push` yarıda kaldıysa: prod veritabanının şu anki hali ile prod'daki fonksiyonlar uyumsuz olabilir. `health`'i ve `sync`'i kontrol et: [senkron-hatasi.md](senkron-hatasi.md).
3. Düzeltme PR'ı açılır; merge edilince yeni koşu başlar. Eski koşuyu tekrar çalıştırmak aynı kodu yükler, ancak geçici bir hatada işe yarar.

## Kapanış
- Son koşu dev ve prod'da yeşil, iki "Sağlık kontrolü" adımı da geçti.
- Sırada bekleyen koşu yok.
