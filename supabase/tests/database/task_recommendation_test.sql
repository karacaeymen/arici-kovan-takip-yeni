-- pgTAP: kural görevlerinin öneri alanları (TODO.md T4.6): sütunlar, biçim kuralları ve senkron
-- fonksiyonunun yeni sütunları taşıması.
begin;
select plan(9);

select has_column('public', 'tasks', 'kind', 'tasks.kind var');
select has_column('public', 'tasks', 'priority', 'tasks.priority var');
select has_column('public', 'tasks', 'window_ends_on', 'tasks.window_ends_on var');
select col_type_is('public', 'tasks', 'message', 'jsonb', 'tasks.message jsonb');

-- Örnek işletme (süper kullanıcı, RLS devre dışı).
insert into auth.users (id) values ('00000000-0000-4000-8000-0000000000c1');
insert into public.businesses (id, owner_id, name, created_at, updated_at)
values ('10000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-8000-0000000000c1', 'C Arıcılık', '2026-11-01T08:00:00Z', '2026-11-01T08:00:00Z');

create function pg_temp.task(p_id uuid, p_extra jsonb) returns jsonb language sql as $$
  select jsonb_build_object(
    'id', p_id, 'business_id', '10000000-0000-4000-8000-0000000000c1', 'apiary_id', null,
    'hive_id', null, 'source', 'rule', 'rule_id', 'spring-check',
    'dedup_key', 'spring-check:apiary:x:2027', 'title', 'calendar.rules.springCheck.title',
    'due_on', '2027-03-01', 'status', 'pending', 'created_at', '2026-11-01T08:00:00Z',
    'updated_at', '2026-11-01T08:00:00Z', 'deleted_at', null
  ) || p_extra;
$$;

select lives_ok(
  $$insert into public.tasks select * from jsonb_populate_record(null::public.tasks, pg_temp.task(
      '40000000-0000-4000-8000-0000000000c1',
      '{"kind": "inspection", "priority": "normal", "window_ends_on": "2027-03-31",
        "message": {"title": {"key": "calendar.rules.springCheck.title", "params": {}}, "reason": null}}'))$$,
  'kural görevi öneri alanlarıyla eklenir'
);
select is(
  (select message -> 'title' ->> 'key' from public.tasks where id = '40000000-0000-4000-8000-0000000000c1'),
  'calendar.rules.springCheck.title',
  'metin JSON olarak saklanır'
);
select throws_ok(
  $$insert into public.tasks select * from jsonb_populate_record(null::public.tasks, pg_temp.task(
      '40000000-0000-4000-8000-0000000000c2', '{"window_ends_on": "2027-02-01"}'))$$,
  '23514',
  null,
  'pencere sonu görev tarihinden önce olamaz'
);
select throws_ok(
  $$insert into public.tasks select * from jsonb_populate_record(null::public.tasks, pg_temp.task(
      '40000000-0000-4000-8000-0000000000c3',
      '{"source": "manual", "rule_id": null, "dedup_key": null, "kind": "inspection"}'))$$,
  '23514',
  null,
  'elle eklenen görevde öneri alanı olamaz'
);
select throws_ok(
  $$insert into public.tasks select * from jsonb_populate_record(null::public.tasks, pg_temp.task(
      '40000000-0000-4000-8000-0000000000c4', '{"message": {"title": "düz metin"}}'))$$,
  '23514',
  null,
  'metin başlık anahtarı taşımalı'
);

select * from finish();
rollback;
