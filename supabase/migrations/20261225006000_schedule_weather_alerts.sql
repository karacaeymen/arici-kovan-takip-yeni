-- Hava uyarılarının zamanlaması (TODO.md T5.6). pg_cron her gün 15:00 UTC'de (Türkiye 18:00)
-- `weather-alerts` Edge Function'ını pg_net ile çağırır; fonksiyon yarın için don, aşırı sıcak ve
-- kuvvetli rüzgâr uyarılarını push ile gönderir.
--
-- Adres ve gizli anahtar repoda değil, Supabase Vault'tadır (ortama göre değişir, anahtar gizlidir):
--   weather_alerts_url  → https://<proje>.supabase.co/functions/v1/weather-alerts/run
--   cron_secret         → Edge Function sırrı `CRON_SECRET` ile aynı, en az 32 karakter
-- İkisinden biri yoksa iş hiçbir şey göndermeden biter (yerel ve henüz ayarlanmamış ortamlar).
--
-- Erişim: çağıran fonksiyon `private` şemasındadır; anon ve authenticated çalıştıramaz.

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create function private.invoke_weather_alerts()
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
begin
  select decrypted_secret into v_url
    from vault.decrypted_secrets where name = 'weather_alerts_url';
  select decrypted_secret into v_secret
    from vault.decrypted_secrets where name = 'cron_secret';
  if v_url is null or v_secret is null then
    raise notice 'weather-alerts: Vault''ta weather_alerts_url ya da cron_secret yok, atlandı';
    return null;
  end if;
  -- pg_net isteği arka planda gönderir; dönen değer `net._http_response` kimliğidir.
  return net.http_post(
    url := v_url,
    headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', v_secret),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
end;
$$;

revoke all on function private.invoke_weather_alerts() from public, anon, authenticated;

select cron.schedule(
  'weather-alerts',
  '0 15 * * *',
  'select private.invoke_weather_alerts()'
);
