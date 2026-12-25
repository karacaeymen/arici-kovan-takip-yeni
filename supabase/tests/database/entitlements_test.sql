-- pgTAP: abonelik hakları ve ücretsiz kovan sınırı (TODO.md T6.2): tablo erişimi, sınır kapalıyken
-- hiçbir şeyin engellenmemesi, sınır açıkken sync/push'un fazlası kovanı reddetmesi, Pro'nun sınırı
-- kaldırması, kullanıcı silinince haklarının silinmesi.
begin;
select plan(26);

select has_table('public', 'entitlements', 'entitlements tablosu var');
select col_is_pk('public', 'entitlements', array['user_id', 'entitlement_id'], 'anahtar: kullanıcı + hak');
select is(
  (select relrowsecurity from pg_class where oid = 'public.entitlements'::regclass),
  true,
  'entitlements: RLS açık'
);
select is(
  (select relrowsecurity from pg_class where oid = 'public.quota_settings'::regclass),
  true,
  'quota_settings: RLS açık'
);
select is(
  (select confdeltype from pg_constraint
    where conrelid = 'public.entitlements'::regclass and contype = 'f'),
  'c'::"char",
  'kullanıcı silinince hakları da silinir (on delete cascade)'
);
select ok(not has_table_privilege('anon', 'public.entitlements', 'select'), 'anon hakları okuyamaz');
select ok(
  not has_table_privilege('authenticated', 'public.entitlements', 'insert')
    and not has_table_privilege('authenticated', 'public.entitlements', 'update'),
  'kullanıcı kendine hak yazamaz'
);
select ok(
  not has_table_privilege('authenticated', 'public.quota_settings', 'update'),
  'kullanıcı sınırı değiştiremez'
);
select is(
  (select free_hive_limit from public.quota_settings),
  null,
  'sınır varsayılan olarak kapalı (K1 kararı bekleniyor)'
);

create function pg_temp.hive(p_id text, p_updated text default '2026-11-01T08:00:00Z',
  p_status text default 'active', p_deleted text default null)
returns jsonb language sql as $$
  select jsonb_build_object('id', ('30000000-0000-4000-8000-0000000000' || p_id)::uuid,
    'business_id', '10000000-0000-4000-8000-0000000000a1', 'apiary_id', '20000000-0000-4000-8000-0000000000a1',
    'number', 1, 'name', null, 'status', p_status, 'notes', null,
    'created_at', '2026-11-01T08:00:00Z', 'updated_at', p_updated, 'deleted_at', p_deleted);
$$;
create function pg_temp.push(p_row jsonb) returns text language sql as $$
  select status || ':' || coalesce(error, '') from public.sync_apply_changes('hives', jsonb_build_array(p_row));
$$;

insert into auth.users (id) values ('00000000-0000-4000-8000-0000000000a1'), ('00000000-0000-4000-8000-0000000000b1');
insert into public.businesses (id, owner_id, name, created_at, updated_at)
values ('10000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000a1', 'A Arıcılık', '2026-11-01T08:00:00Z', '2026-11-01T08:00:00Z');
insert into public.apiaries (id, business_id, name, created_at, updated_at)
values ('20000000-0000-4000-8000-0000000000a1', '10000000-0000-4000-8000-0000000000a1', 'A1', '2026-11-01T08:00:00Z', '2026-11-01T08:00:00Z');
insert into public.entitlements (user_id, entitlement_id, expires_at, last_event_id, last_event_at)
values ('00000000-0000-4000-8000-0000000000b1', 'pro', now() + interval '30 days', 'olay-b', now());

grant execute on function pg_temp.push(jsonb) to authenticated;
grant execute on function pg_temp.hive(text, text, text, text) to authenticated;

-- A kullanıcısı (Pro değil), sınır kapalı
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-0000000000a1", "role": "authenticated"}', true);

select is(pg_temp.push(pg_temp.hive('01')), 'applied:', 'sınır kapalı: 1. kovan');
select is(pg_temp.push(pg_temp.hive('02')), 'applied:', 'sınır kapalı: 2. kovan');
select is(pg_temp.push(pg_temp.hive('03')), 'applied:', 'sınır kapalı: 3. kovan');
select is((select count(*)::int from public.quota_settings), 1, 'kullanıcı sınırı okuyabilir');
select is_empty('select 1 from public.entitlements', 'A başkasının hakkını göremez');

-- Sınır 2 kovan (süper kullanıcı açar)
reset role;
update public.quota_settings set free_hive_limit = 2;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-0000000000a1", "role": "authenticated"}', true);

select is(pg_temp.push(pg_temp.hive('04')), 'rejected:BQ001', 'sınır dolu: yeni kovan reddedilir');
select is(
  pg_temp.push(pg_temp.hive('01', '2026-11-02T08:00:00Z')),
  'applied:',
  'sınırı aşmış kullanıcının var olan kovanı yine güncellenir'
);
select is(pg_temp.push(pg_temp.hive('05', p_status => 'dead')), 'applied:', 'ölü kovan sayılmaz, eklenir');
select is(
  pg_temp.push(pg_temp.hive('03', '2026-11-03T08:00:00Z', p_deleted => '2026-11-03T08:00:00Z')),
  'applied:',
  'kovan silinebilir'
);
select is(
  pg_temp.push(pg_temp.hive('02', '2026-11-03T08:00:00Z', p_deleted => '2026-11-03T08:00:00Z')),
  'applied:',
  'ikinci kovan da silinir (etkin kovan: 1)'
);
select is(pg_temp.push(pg_temp.hive('06')), 'applied:', 'yer açılınca yeni kovan eklenir (2/2)');
select is(
  pg_temp.push(pg_temp.hive('02', '2026-11-04T08:00:00Z')),
  'rejected:BQ001',
  'silinmiş kovanı geri almak da sınıra takılır'
);
select is(
  pg_temp.push(pg_temp.hive('05', '2026-11-04T08:00:00Z')),
  'rejected:BQ001',
  'ölü kovanı yeniden etkin yapmak da sınıra takılır'
);

-- A Pro olur
reset role;
insert into public.entitlements (user_id, entitlement_id, expires_at, last_event_id, last_event_at)
values ('00000000-0000-4000-8000-0000000000a1', 'pro', now() + interval '30 days', 'olay-a', now());
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-0000000000a1", "role": "authenticated"}', true);

select is(pg_temp.push(pg_temp.hive('07')), 'applied:', 'Pro: sınır yok');
select is(
  (select count(*)::int from public.entitlements),
  1,
  'A yalnızca kendi hakkını görür'
);

-- Pro süresi dolar
reset role;
update public.entitlements set expires_at = now() - interval '1 minute'
 where user_id = '00000000-0000-4000-8000-0000000000a1';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-0000000000a1", "role": "authenticated"}', true);

select is(pg_temp.push(pg_temp.hive('08')), 'rejected:BQ001', 'süresi dolan hak sınırı kaldırmaz');

reset role;
delete from auth.users where id = '00000000-0000-4000-8000-0000000000b1';
select is_empty(
  $$select 1 from public.entitlements where user_id = '00000000-0000-4000-8000-0000000000b1'$$,
  'kullanıcı silinince hakları silinir'
);

select * from finish();
rollback;
