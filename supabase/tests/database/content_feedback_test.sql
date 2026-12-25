-- pgTAP: içerik geri bildirimi (TODO.md T4.3): biçim kuralları, kullanıcı izolasyonu (yalnızca
-- kendi kaydını ekler ve okur; değiştiremez, silemez), yazılamayan sunucu sütunu ve kullanıcı
-- silinince kayıtların silinmesi.
begin;
select plan(24);

select has_table('public', 'content_feedback', 'content_feedback tablosu var');
select col_is_pk('public', 'content_feedback', 'id', 'anahtar: istemcide üretilen id');
select is(
  (select relrowsecurity from pg_class where oid = 'public.content_feedback'::regclass),
  true,
  'RLS açık'
);
select fk_ok('public', 'content_feedback', 'user_id', 'auth', 'users', 'id', 'user_id → auth.users');
select is(
  (select confdeltype from pg_constraint
    where conrelid = 'public.content_feedback'::regclass and contype = 'f'),
  'c'::"char",
  'kullanıcı silinince geri bildirimleri de silinir (on delete cascade)'
);

insert into auth.users (id) values ('00000000-0000-4000-8000-0000000000a1'), ('00000000-0000-4000-8000-0000000000b1');
-- B'nin kaydı (süper kullanıcı)
insert into public.content_feedback (id, user_id, content_type, content_key, reason, created_at)
values ('50000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-0000000000b1',
        'rule', 'spring-check', 'too_early', '2026-12-25T08:00:00Z');

-- A kullanıcısı olarak
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-0000000000a1", "role": "authenticated"}', true);

select lives_ok(
  $$insert into public.content_feedback
      (id, content_type, content_key, reason, comment, climate_profile_code, suggested_on, created_at)
    values ('50000000-0000-4000-8000-0000000000a1', 'rule', 'spring-check', 'too_early',
            'Bizde mart sonunda yapılır', 'karadeniz_dogu', '2027-03-01', '2026-12-25T09:00:00Z')$$,
  'A kural önerisine geri bildirim ekler (user_id varsayılanı kendisi)'
);
select is(
  (select user_id from public.content_feedback where id = '50000000-0000-4000-8000-0000000000a1'),
  '00000000-0000-4000-8000-0000000000a1'::uuid,
  'user_id oturumdaki kullanıcıdır'
);
select lives_ok(
  $$insert into public.content_feedback (id, content_type, content_key, reason, created_at)
    values ('50000000-0000-4000-8000-0000000000a2', 'reference_item', 'nectar_flows:kekik',
            'not_applicable', '2026-12-25T09:00:00Z')$$,
  'A referans öğesine geri bildirim ekler'
);
select lives_ok(
  $$insert into public.content_feedback (id, content_type, content_key, reason, created_at)
    values ('50000000-0000-4000-8000-0000000000a1', 'rule', 'spring-check', 'too_early',
            '2026-12-25T09:00:00Z')
    on conflict (id) do nothing$$,
  'aynı kaydın tekrar gönderimi sessizce yok sayılır (çevrimdışı kuyruk)'
);
select results_eq(
  'select id from public.content_feedback order by id',
  $$values ('50000000-0000-4000-8000-0000000000a1'::uuid), ('50000000-0000-4000-8000-0000000000a2'::uuid)$$,
  'A yalnızca kendi kayıtlarını görür'
);
select throws_ok(
  $$insert into public.content_feedback (id, user_id, content_type, content_key, reason, created_at)
    values ('50000000-0000-4000-8000-0000000000a3', '00000000-0000-4000-8000-0000000000b1',
            'rule', 'spring-check', 'too_late', '2026-12-25T09:00:00Z')$$,
  '42501',
  null,
  'A, B adına kayıt ekleyemez'
);
select throws_ok(
  $$insert into public.content_feedback (id, content_type, content_key, reason, created_at, received_at)
    values ('50000000-0000-4000-8000-0000000000a4', 'rule', 'spring-check', 'too_late',
            '2026-12-25T09:00:00Z', '2020-01-01T00:00:00Z')$$,
  '42501',
  null,
  'A, sunucunun alınma zamanını yazamaz'
);
select throws_ok(
  $$update public.content_feedback set reason = 'other'$$,
  '42501',
  null,
  'A kaydını değiştiremez'
);
select throws_ok(
  'delete from public.content_feedback',
  '42501',
  null,
  'A kaydını silemez'
);
select throws_ok(
  $$insert into public.content_feedback (id, content_type, content_key, reason, created_at)
    values ('50000000-0000-4000-8000-0000000000a5', 'rule', 'Spring Check', 'too_late',
            '2026-12-25T09:00:00Z')$$,
  '23514',
  null,
  'kural kimliği kebab-case olmalı'
);
select throws_ok(
  $$insert into public.content_feedback (id, content_type, content_key, reason, created_at)
    values ('50000000-0000-4000-8000-0000000000a5', 'reference_item', 'kekik', 'too_late',
            '2026-12-25T09:00:00Z')$$,
  '23514',
  null,
  'referans öğesi anahtarı tablo:kod biçiminde olmalı'
);
select throws_ok(
  $$insert into public.content_feedback (id, content_type, content_key, reason, created_at)
    values ('50000000-0000-4000-8000-0000000000a5', 'video', 'spring-check', 'too_late',
            '2026-12-25T09:00:00Z')$$,
  '23514',
  null,
  'içerik türü bilinen türlerden olmalı'
);
select throws_ok(
  $$insert into public.content_feedback (id, content_type, content_key, reason, created_at)
    values ('50000000-0000-4000-8000-0000000000a5', 'rule', 'spring-check', 'wrong',
            '2026-12-25T09:00:00Z')$$,
  '23514',
  null,
  'neden bilinen nedenlerden olmalı'
);
select throws_ok(
  $$insert into public.content_feedback (id, content_type, content_key, reason, comment, created_at)
    values ('50000000-0000-4000-8000-0000000000a5', 'rule', 'spring-check', 'other', ' boşluklu ',
            '2026-12-25T09:00:00Z')$$,
  '23514',
  null,
  'not baştan ve sondan boşluksuz olmalı'
);
select throws_ok(
  $$insert into public.content_feedback (id, content_type, content_key, reason, comment, created_at)
    values ('50000000-0000-4000-8000-0000000000a5', 'rule', 'spring-check', 'other', repeat('a', 501),
            '2026-12-25T09:00:00Z')$$,
  '23514',
  null,
  'not en fazla 500 karakter'
);
select throws_ok(
  $$insert into public.content_feedback (id, content_type, content_key, reason, climate_profile_code, created_at)
    values ('50000000-0000-4000-8000-0000000000a5', 'rule', 'spring-check', 'other', '39.9,32.9',
            '2026-12-25T09:00:00Z')$$,
  '23514',
  null,
  'bölge yalnızca iklim profili kodu olabilir (konum saklanmaz)'
);
select throws_ok(
  $$insert into public.content_feedback (id, content_type, content_key, reason, created_at)
    values ('50000000-0000-4000-8000-0000000000a5', 'rule', 'spring-check', 'other',
            now() + interval '2 days')$$,
  '23514',
  null,
  'bildirim zamanı bir günden fazla ileride olamaz'
);

-- Oturumsuz (anon)
reset role;
set local role anon;
select throws_ok(
  'select * from public.content_feedback',
  '42501',
  null,
  'oturumsuz istek kayıtları okuyamaz'
);

-- Kullanıcı silinince (hesap silme, T6.5)
reset role;
delete from auth.users where id = '00000000-0000-4000-8000-0000000000a1';
select is(
  (select count(*)::int from public.content_feedback where user_id = '00000000-0000-4000-8000-0000000000a1'),
  0,
  'silinen kullanıcının geri bildirimleri silinir'
);

select * from finish();
rollback;
