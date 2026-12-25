-- pgTAP: push bildirim belirteçleri (TODO.md T5.5): biçim kuralları, kullanıcı izolasyonu,
-- `register_push_token` ile kayıt ve hesap değişiminde taşıma, kullanıcı silinince silinme.
begin;
select plan(24);

select has_table('public', 'push_tokens', 'push_tokens tablosu var');
select col_is_pk('public', 'push_tokens', 'token', 'anahtar: belirteç (bir telefon tek hesaba bağlı)');
select is(
  (select relrowsecurity from pg_class where oid = 'public.push_tokens'::regclass),
  true,
  'RLS açık'
);
select fk_ok('public', 'push_tokens', 'user_id', 'auth', 'users', 'id', 'user_id → auth.users');
select is(
  (select confdeltype from pg_constraint
    where conrelid = 'public.push_tokens'::regclass and contype = 'f'),
  'c'::"char",
  'kullanıcı silinince belirteçleri de silinir (on delete cascade)'
);
select ok(
  not has_function_privilege('anon', 'public.register_push_token(text, text)', 'execute'),
  'anon register_push_token çağıramaz'
);

insert into auth.users (id) values ('00000000-0000-4000-8000-0000000000a1'), ('00000000-0000-4000-8000-0000000000b1');

-- Biçim kuralları (süper kullanıcı)
select throws_ok(
  $$insert into public.push_tokens (token, user_id, platform)
    values ('abc', '00000000-0000-4000-8000-0000000000a1', 'ios')$$,
  '23514', null, 'belirteç Expo biçiminde olmalı'
);
select throws_ok(
  $$insert into public.push_tokens (token, user_id, platform)
    values ('ExponentPushToken[aaaa]', '00000000-0000-4000-8000-0000000000a1', 'web')$$,
  '23514', null, 'platform yalnızca ios ya da android'
);

-- A kullanıcısı
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-0000000000a1", "role": "authenticated"}', true);

select lives_ok(
  $$select public.register_push_token('ExponentPushToken[telefonA]', 'ios')$$,
  'A kendi belirtecini kaydeder'
);
select lives_ok(
  $$select public.register_push_token('ExponentPushToken[telefonA]', 'ios')$$,
  'aynı belirteci yeniden kaydetmek hata vermez'
);
select is(
  (select count(*)::int from public.push_tokens),
  1,
  'yeniden kayıt ikinci satır açmaz'
);
select is(
  (select user_id from public.push_tokens where token = 'ExponentPushToken[telefonA]'),
  '00000000-0000-4000-8000-0000000000a1'::uuid,
  'belirteç A''ya bağlı'
);
select throws_ok(
  $$insert into public.push_tokens (token, user_id, platform)
    values ('ExponentPushToken[sahte]', '00000000-0000-4000-8000-0000000000b1', 'ios')$$,
  '42501', null, 'kullanıcı tabloya doğrudan yazamaz (başkası adına kayıt yok)'
);
select throws_ok(
  $$update public.push_tokens set user_id = '00000000-0000-4000-8000-0000000000b1'$$,
  '42501', null, 'kullanıcı belirteci doğrudan değiştiremez'
);
select throws_ok(
  $$select public.register_push_token('gecersiz', 'ios')$$,
  '23514', null, 'fonksiyon da biçim kuralına uyar'
);

-- B kullanıcısı
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-0000000000b1", "role": "authenticated"}', true);

select is((select count(*)::int from public.push_tokens), 0, 'B, A''nın belirtecini göremez');
select is_empty(
  $$delete from public.push_tokens where token = 'ExponentPushToken[telefonA]' returning token$$,
  'B, A''nın belirtecini silemez'
);
select lives_ok(
  $$select public.register_push_token('ExponentPushToken[telefonB]', 'android')$$,
  'B kendi belirtecini kaydeder'
);
-- Aynı telefonda A çıkış yaptı (silme yapılamadı), B giriş yaptı.
select lives_ok(
  $$select public.register_push_token('ExponentPushToken[telefonA]', 'android')$$,
  'B, A''nın telefonunda giriş yapınca belirteci kaydeder'
);
select is(
  (select count(*)::int from public.push_tokens),
  2,
  'belirteç B''ye taşındı; B iki belirtecini görür'
);
select is(
  (select platform from public.push_tokens where token = 'ExponentPushToken[telefonA]'),
  'android',
  'taşınan kaydın platformu güncellenir'
);
select isnt_empty(
  $$delete from public.push_tokens where token = 'ExponentPushToken[telefonB]' returning token$$,
  'B kendi belirtecini siler (çıkış)'
);

-- A artık o telefonda değil
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-0000000000a1", "role": "authenticated"}', true);
select is((select count(*)::int from public.push_tokens), 0, 'taşınan belirteç A''da görünmez');

-- Hesap silme (T6.5)
reset role;
delete from auth.users where id = '00000000-0000-4000-8000-0000000000b1';
select is(
  (select count(*)::int from public.push_tokens),
  0,
  'B silinince belirteçleri de silindi'
);

select * from finish();
rollback;
