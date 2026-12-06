-- Referans içerik (TODO.md T4.1): iklim profilleri, nektar akışları, ilaç ürünleri gibi herkes için
-- aynı olan, sürümlü veriler. İstemci önce manifesti (tablo → sürüm) okur, yalnızca sürümü
-- değişen tabloyu indirir ve çevrimdışı önbellekten çalışır.
--
-- Tasarım: tek esnek içerik tablosu. Her satır bir referans tablosuna (`table_name`) ait, kodla
-- (`code`) tanınır ve içeriği `data` (jsonb) içindedir. Alanlar ve doğrulama istemcideki domain
-- şemalarındadır (T4.2); yeni bir referans tablosu eklemek migration gerektirmez.
-- Yazma yalnızca migration/seed (süper kullanıcı) ya da service_role ile yapılır; kullanıcılar
-- yalnızca okur.

-- Referans tabloları ve sürümleri (manifest). Sürüm, tablodaki her değişiklikte 1 artar.
create table public.reference_tables (
  name text primary key
    constraint reference_tables_name_format check (name ~ '^[a-z][a-z0-9_]{1,62}$'),
  version integer not null default 0
    constraint reference_tables_version_nonnegative check (version >= 0),
  updated_at timestamptz not null default now()
);

-- Referans içerik satırları.
create table public.reference_items (
  table_name text not null
    references public.reference_tables (name) on update cascade on delete cascade,
  code text not null
    constraint reference_items_code_length check (char_length(code) between 1 and 100),
  sort_order integer not null default 0,
  data jsonb not null default '{}'::jsonb
    constraint reference_items_data_object check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now(),
  primary key (table_name, code)
);

-- Sürüm artırma: içerik değişince ilgili tablonun sürümü bir kez (deyim başına) artar.
-- Böylece yüz satırlık bir seed sürümü yüz değil bir artırır.
create or replace function public.reference_bump_version()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.reference_tables t
       set version = t.version + 1, updated_at = now()
     where t.name in (select distinct n.table_name from new_rows n);
  elsif tg_op = 'UPDATE' then
    update public.reference_tables t
       set version = t.version + 1, updated_at = now()
     where t.name in (
       select n.table_name from new_rows n
       union
       select o.table_name from old_rows o
     );
  else
    update public.reference_tables t
       set version = t.version + 1, updated_at = now()
     where t.name in (select distinct o.table_name from old_rows o);
  end if;
  return null;
end;
$$;

create trigger reference_items_bump_on_insert
  after insert on public.reference_items
  referencing new table as new_rows
  for each statement execute function public.reference_bump_version();

create trigger reference_items_bump_on_update
  after update on public.reference_items
  referencing new table as new_rows old table as old_rows
  for each statement execute function public.reference_bump_version();

create trigger reference_items_bump_on_delete
  after delete on public.reference_items
  referencing old table as old_rows
  for each statement execute function public.reference_bump_version();

-- Satırın kendi güncellenme zamanı.
create or replace function public.reference_items_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger reference_items_touch
  before update on public.reference_items
  for each row execute function public.reference_items_touch();

-- Bir referans tablosunun sürümü ve içeriği, tek okumada (sürüm ile içerik birbirini tutsun).
-- Tablo yoksa satır dönmez.
create or replace function public.reference_table_content(p_name text)
returns table (version integer, items jsonb)
language sql
stable
security invoker
set search_path = ''
as $$
  select t.version,
         coalesce(
           (select jsonb_agg(
                     jsonb_build_object('code', i.code, 'sort_order', i.sort_order, 'data', i.data)
                     order by i.sort_order, i.code)
              from public.reference_items i
             where i.table_name = t.name),
           '[]'::jsonb)
    from public.reference_tables t
   where t.name = p_name;
$$;

-- Erişim: oturum açmış kullanıcılar okur; kimse istemciden yazamaz.
alter table public.reference_tables enable row level security;
alter table public.reference_items enable row level security;

create policy reference_tables_select on public.reference_tables
  for select to authenticated using (true);
create policy reference_items_select on public.reference_items
  for select to authenticated using (true);

revoke all on public.reference_tables, public.reference_items from anon;
revoke insert, update, delete, truncate on public.reference_tables, public.reference_items
  from authenticated;
grant select on public.reference_tables, public.reference_items to authenticated;

revoke execute on function public.reference_table_content(text) from public, anon;
grant execute on function public.reference_table_content(text) to authenticated, service_role;
revoke execute on function public.reference_bump_version() from public, anon, authenticated;
revoke execute on function public.reference_items_touch() from public, anon, authenticated;
