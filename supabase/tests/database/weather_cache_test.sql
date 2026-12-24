-- pgTAP: hava tahmini önbelleği (TODO.md T5.1): biçim kuralları ve erişim (yalnızca service_role
-- okur ve yazar; oturum açmış ya da oturumsuz kullanıcı hiçbir şey yapamaz).
begin;
select plan(18);

select has_table('public', 'weather_cache', 'weather_cache tablosu var');
select col_is_pk('public', 'weather_cache', array['provider', 'key'], 'anahtar: sağlayıcı + ızgara');
select is(
  (select relrowsecurity from pg_class where oid = 'public.weather_cache'::regclass),
  true,
  'RLS açık'
);

-- Örnek kayıt (süper kullanıcı)
insert into public.weather_cache (provider, key, payload, fetched_at, expires_at)
values ('open-meteo', '39.9,32.9', '{"hourly": []}', '2026-12-24 09:00+00', '2026-12-24 10:00+00');

select lives_ok(
  $$insert into public.weather_cache (provider, key, payload, fetched_at, expires_at)
    values ('met-norway', '39.9,32.9', '{}', '2026-12-24 09:00+00', '2026-12-24 10:00+00'),
           ('open-meteo', '-33.9,-151.2', '{}', '2026-12-24 09:00+00', '2026-12-24 10:00+00')$$,
  'başka sağlayıcı aynı hücreyi ayrı saklar; eksi koordinat geçerli'
);
select throws_ok(
  $$insert into public.weather_cache (provider, key, payload, fetched_at, expires_at)
    values ('open-meteo', '39.9,32.9', '{}', '2026-12-24 09:00+00', '2026-12-24 10:00+00')$$,
  '23505',
  null,
  'aynı sağlayıcı + hücre ikinci kez eklenemez'
);
select throws_ok(
  $$insert into public.weather_cache (provider, key, payload, fetched_at, expires_at)
    values ('open-meteo', '39.93,32.86', '{}', '2026-12-24 09:00+00', '2026-12-24 10:00+00')$$,
  '23514',
  null,
  'anahtar bir ondalıklı ızgara biçiminde olmalı (tam konum saklanmaz)'
);
select throws_ok(
  $$insert into public.weather_cache (provider, key, payload, fetched_at, expires_at)
    values ('Open Meteo', '39.9,32.9', '{}', '2026-12-24 09:00+00', '2026-12-24 10:00+00')$$,
  '23514',
  null,
  'sağlayıcı adı küçük harf ve tire'
);
select throws_ok(
  $$insert into public.weather_cache (provider, key, payload, fetched_at, expires_at)
    values ('open-meteo', '40.0,33.0', '[1]', '2026-12-24 09:00+00', '2026-12-24 10:00+00')$$,
  '23514',
  null,
  'içerik nesne olmalı'
);
select throws_ok(
  $$insert into public.weather_cache (provider, key, payload, fetched_at, expires_at)
    values ('open-meteo', '40.0,33.0', '{}', '2026-12-24 10:00+00', '2026-12-24 10:00+00')$$,
  '23514',
  null,
  'bitiş, alınma anından sonra olmalı'
);

-- Oturum açmış kullanıcı olarak
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-0000000000a1", "role": "authenticated"}', true);

select throws_ok(
  'select * from public.weather_cache',
  '42501',
  null,
  'kullanıcı önbelleği okuyamaz'
);
select throws_ok(
  $$insert into public.weather_cache (provider, key, payload, fetched_at, expires_at)
    values ('open-meteo', '41.0,29.0', '{}', '2026-12-24 09:00+00', '2026-12-24 10:00+00')$$,
  '42501',
  null,
  'kullanıcı önbelleğe yazamaz'
);
select throws_ok(
  $$update public.weather_cache set payload = '{"sahte": true}'$$,
  '42501',
  null,
  'kullanıcı önbelleği değiştiremez'
);
select throws_ok(
  'delete from public.weather_cache',
  '42501',
  null,
  'kullanıcı önbelleği silemez'
);

-- Oturumsuz (anon)
reset role;
set local role anon;
select throws_ok(
  'select * from public.weather_cache',
  '42501',
  null,
  'oturumsuz istek önbelleği okuyamaz'
);

-- Edge Function (service_role)
reset role;
set local role service_role;
select is(
  (select count(*)::int from public.weather_cache where key = '39.9,32.9'),
  2,
  'service_role okur'
);
select lives_ok(
  $$insert into public.weather_cache (provider, key, payload, fetched_at, expires_at)
    values ('open-meteo', '39.9,32.9', '{"hourly": [1]}', '2026-12-24 11:00+00', '2026-12-24 12:00+00')
    on conflict (provider, key) do update
      set payload = excluded.payload,
          fetched_at = excluded.fetched_at,
          expires_at = excluded.expires_at$$,
  'service_role kaydın üzerine yazar (upsert)'
);
select is(
  (select payload from public.weather_cache where provider = 'open-meteo' and key = '39.9,32.9'),
  '{"hourly": [1]}'::jsonb,
  'upsert yeni içeriği yazar'
);
select lives_ok(
  $$delete from public.weather_cache where provider = 'met-norway'$$,
  'service_role kayıt silebilir'
);

select * from finish();
rollback;
