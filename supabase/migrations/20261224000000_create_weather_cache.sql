-- Hava tahmini önbelleği (TODO.md T5.1). `weather-forecast` Edge Function'ı sağlayıcıdan aldığı
-- tahmini, koordinatları 0,1°'ye (~11 km) yuvarlanmış ızgara hücresine göre saklar: aynı hücredeki
-- arılıklar aynı kaydı paylaşır, sağlayıcı daha az çağrılır. Kayıt, süresi dolduktan sonra da
-- silinmez; sağlayıcıya ulaşılamazsa "bayat" olarak döndürülür (`stale: true`).
--
-- Erişim: yalnızca service_role (Edge Function) okur ve yazar; kullanıcılar için yetki ve politika
-- yoktur. Kullanıcı tahmine yalnızca kendi arılığı üzerinden, fonksiyon aracılığıyla ulaşır
-- (arılık kullanıcının JWT'siyle, RLS altında okunur). Tablo kullanıcılara açık olsaydı, kayıt
-- bulunan ızgara hücreleri başka arıcıların arılıklarının yaklaşık yerini ele verirdi; yazılabilseydi
-- bir kullanıcı aynı hücredeki herkesin gördüğü tahmini bozabilirdi.

create table public.weather_cache (
  -- Sağlayıcı kaydındaki ad (`weather-forecast/providers/weather-provider.ts`), ör. `open-meteo`.
  provider text not null
    constraint weather_cache_provider_format check (provider ~ '^[a-z][a-z0-9-]{1,49}$'),
  -- Izgara anahtarı: `enlem,boylam`, bir ondalık basamakla; ör. `39.9,32.9`.
  key text not null
    constraint weather_cache_key_format check (key ~ '^-?[0-9]{1,2}\.[0-9],-?[0-9]{1,3}\.[0-9]$'),
  -- Sağlayıcıdan bağımsız tahmin (current, hourly, daily); biçimi fonksiyon doğrular.
  payload jsonb not null
    constraint weather_cache_payload_object check (jsonb_typeof(payload) = 'object'),
  fetched_at timestamptz not null,
  expires_at timestamptz not null,
  constraint weather_cache_expiry_after_fetch check (expires_at > fetched_at),
  primary key (provider, key)
);

alter table public.weather_cache enable row level security;

-- Politika yok: anon ve authenticated hiçbir satırı göremez; yetkileri de geri alınır.
revoke all on public.weather_cache from public, anon, authenticated;
grant select, insert, update, delete on public.weather_cache to service_role;
