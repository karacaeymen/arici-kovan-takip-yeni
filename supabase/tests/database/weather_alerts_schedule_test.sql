-- Hava uyarısı zamanlaması (T5.6): cron işi, çağıran fonksiyon ve yetkiler.
begin;
select plan(7);

select has_extension('pg_cron', 'pg_cron kurulu');
select has_extension('pg_net', 'pg_net kurulu');

select is(
  (select schedule from cron.job where jobname = 'weather-alerts'),
  '0 15 * * *',
  'weather-alerts işi her gün 15:00 UTC''de'
);
select is(
  (select command from cron.job where jobname = 'weather-alerts'),
  'select private.invoke_weather_alerts()',
  'iş çağıran fonksiyonu çalıştırır'
);

select ok(
  not has_function_privilege('anon', 'private.invoke_weather_alerts()', 'execute')
    and not has_function_privilege('authenticated', 'private.invoke_weather_alerts()', 'execute'),
  'anon ve authenticated fonksiyonu çalıştıramaz'
);
select ok(
  not has_schema_privilege('authenticated', 'private', 'usage'),
  'authenticated private şemasını kullanamaz'
);

-- Vault'ta adres ve anahtar yokken istek gönderilmez.
delete from vault.secrets where name in ('weather_alerts_url', 'cron_secret');
select is(private.invoke_weather_alerts(), null::bigint, 'ayar yoksa istek gönderilmez');

select * from finish();
rollback;
