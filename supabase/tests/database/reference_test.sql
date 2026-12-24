-- pgTAP: referans içerik tabloları (TODO.md T4.1): sürümün kendiliğinden artması, içerik
-- fonksiyonu ve erişim (oturum açmış kullanıcı okur, kimse istemciden yazamaz).
begin;
select plan(16);

select has_table('public', 'reference_tables', 'reference_tables tablosu var');
select has_table('public', 'reference_items', 'reference_items tablosu var');

-- Örnek veri (süper kullanıcı)
insert into public.reference_tables (name) values ('ornek_iklim'), ('ornek_ilac');

select is(
  (select version from public.reference_tables where name = 'ornek_iklim'),
  0,
  'yeni tablonun sürümü 0'
);

insert into public.reference_items (table_name, code, sort_order, data)
values ('ornek_iklim', 'ege_kiyi', 2, '{"name": "Ege kıyısı"}'),
       ('ornek_iklim', 'karadeniz', 1, '{"name": "Karadeniz"}'),
       ('ornek_iklim', 'ic_anadolu', 1, '{"name": "İç Anadolu"}');

select is(
  (select version from public.reference_tables where name = 'ornek_iklim'),
  1,
  'çok satırlı ekleme sürümü bir kez artırır'
);
select is(
  (select version from public.reference_tables where name = 'ornek_ilac'),
  0,
  'başka tablonun sürümü değişmez'
);

update public.reference_items set data = '{"name": "Ege"}' where code = 'ege_kiyi';
select is(
  (select version from public.reference_tables where name = 'ornek_iklim'),
  2,
  'güncelleme sürümü artırır'
);

delete from public.reference_items where code = 'karadeniz';
select is(
  (select version from public.reference_tables where name = 'ornek_iklim'),
  3,
  'silme sürümü artırır'
);

select throws_ok(
  $$insert into public.reference_items (table_name, code, data) values ('ornek_iklim', 'x', '[1]')$$,
  '23514',
  null,
  'içerik nesne olmalı'
);
select throws_ok(
  $$insert into public.reference_tables (name) values ('Büyük Harf')$$,
  '23514',
  null,
  'tablo adı küçük harf ve alt çizgi olmalı'
);

-- Oturum açmış kullanıcı olarak
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-0000000000a1", "role": "authenticated"}', true);

-- Yalnızca bu testin tabloları: seed'ler (supabase/seed/reference) de manifestte satır açar.
select results_eq(
  $$select name, version from public.reference_tables
     where name in ('ornek_iklim', 'ornek_ilac') order by name$$,
  $$values ('ornek_iklim'::text, 3), ('ornek_ilac'::text, 0)$$,
  'kullanıcı manifesti okur'
);
select is(
  (select items from public.reference_table_content('ornek_iklim')),
  '[{"code": "ic_anadolu", "data": {"name": "İç Anadolu"}, "sort_order": 1},
    {"code": "ege_kiyi", "data": {"name": "Ege"}, "sort_order": 2}]'::jsonb,
  'içerik sıra numarası ve koda göre sıralı gelir'
);
select is(
  (select version from public.reference_table_content('ornek_iklim')),
  3,
  'içerik sürümüyle birlikte gelir'
);
select is(
  (select items from public.reference_table_content('ornek_ilac')),
  '[]'::jsonb,
  'boş tablo boş liste döner'
);
select is_empty(
  $$select * from public.reference_table_content('olmayan')$$,
  'olmayan tablo için satır dönmez'
);
select throws_ok(
  $$insert into public.reference_items (table_name, code) values ('ornek_iklim', 'yeni')$$,
  '42501',
  null,
  'kullanıcı içerik ekleyemez'
);

-- Oturumsuz (anon)
reset role;
set local role anon;
select throws_ok(
  'select * from public.reference_tables',
  '42501',
  null,
  'oturumsuz istek manifesti okuyamaz'
);

select * from finish();
rollback;
