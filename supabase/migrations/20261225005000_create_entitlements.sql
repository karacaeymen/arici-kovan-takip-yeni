-- Abonelik hakları ve ücretsiz kovan sınırı (TODO.md T6.2).
--
-- `entitlements`: RevenueCat'in bildirdiği haklar (ör. Pro). Yalnızca `revenuecat-webhook`
-- (service_role) yazar; kullanıcı kendi satırlarını okur. Kullanıcı silinince satırları da silinir.
--
-- `quota_settings`: tek satırlık ayar. `free_hive_limit` boşsa (varsayılan) sınır KAPALIDIR:
-- K1 kararı (ücretsiz kovan sayısı) verilene kadar kimsenin kovan eklemesi engellenmez. Karar
-- verilince sınır yeni bir migration'la açılır, ör.
--   update public.quota_settings set free_hive_limit = 5;
--
-- Sınır sunucuda `hives` tablosundaki bir tetikleyiciyle uygulanır: istemci kontrolü atlansa da
-- `sync_apply_changes` o satırı reddeder (SQLSTATE `BQ001` → sync yanıtında `quota_exceeded`).

create table public.entitlements (
  user_id uuid not null references auth.users (id) on delete cascade,
  -- RevenueCat'teki hak kimliği, ör. `pro`.
  entitlement_id text not null
    constraint entitlements_entitlement_id_format check (entitlement_id ~ '^[A-Za-z0-9_.-]{1,100}$'),
  -- Hakkın bittiği an; boşsa süresiz (ömür boyu satın alma).
  expires_at timestamptz,
  product_id text check (char_length(product_id) <= 200),
  store text check (char_length(store) <= 50),
  environment text check (environment in ('SANDBOX', 'PRODUCTION')),
  -- Bu satırı son değiştiren RevenueCat olayı. Daha eski bir olay geç gelirse uygulanmaz.
  last_event_id text not null check (char_length(last_event_id) <= 200),
  last_event_at timestamptz not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, entitlement_id)
);

alter table public.entitlements enable row level security;

revoke all on public.entitlements from public, anon, authenticated;
grant select on public.entitlements to authenticated;
grant select, insert, update, delete on public.entitlements to service_role;

create policy entitlements_select on public.entitlements
  for select to authenticated
  using (user_id = (select auth.uid()));

create table public.quota_settings (
  id boolean primary key default true constraint quota_settings_single_row check (id),
  -- Pro olmayan bir kullanıcının en fazla etkin kovan sayısı. Boş: sınır yok.
  free_hive_limit integer constraint quota_settings_free_hive_limit check (free_hive_limit > 0)
);

insert into public.quota_settings (id, free_hive_limit) values (true, null);

alter table public.quota_settings enable row level security;

revoke all on public.quota_settings from public, anon, authenticated;
grant select on public.quota_settings to authenticated;
grant select, update on public.quota_settings to service_role;

-- Sınır gizli değildir; uygulama "x/5 kovan" gösterebilsin diye herkes (oturum açmış) okur.
create policy quota_settings_select on public.quota_settings
  for select to authenticated
  using (true);

-- Kullanıcının şu an geçerli bir hakkı var mı?
create function public.has_active_entitlement(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.entitlements e
     where e.user_id = p_user_id
       and (e.expires_at is null or e.expires_at > now())
  );
$$;

revoke execute on function public.has_active_entitlement(uuid) from public, anon, authenticated;
grant execute on function public.has_active_entitlement(uuid) to service_role;

-- Bir kovan etkin sayılır: silinmemiş ve durumu `active` (ölü, satılmış, birleştirilmiş sayılmaz).
-- Yeni etkin kovan eklenirken ya da bir kovan yeniden etkin olurken (silme geri alma, durumun
-- `active`'e dönmesi) işletme sahibinin bütün işletmelerindeki etkin kovanlar sayılır; Pro değilse
-- ve sınıra ulaşıldıysa satır reddedilir. Var olan kovanların güncellenmesi hiç engellenmez.
-- `security definer`: sayım ve hak kontrolü RLS'e takılmasın (yalnızca reddeder, veri döndürmez).
create function public.hives_enforce_quota()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_limit integer;
  v_owner uuid;
  v_count integer;
begin
  if new.deleted_at is not null or new.status <> 'active' then
    return new;
  end if;
  if tg_op = 'UPDATE' and old.deleted_at is null and old.status = 'active' then
    return new;
  end if;
  -- `insert ... on conflict do update` (sync_apply_changes) önce BEFORE INSERT tetikleyicisini
  -- çalıştırır. Kayıt zaten varsa bu bir güncellemedir; kararı BEFORE UPDATE tetikleyicisi verir.
  if tg_op = 'INSERT' and exists (select 1 from public.hives h where h.id = new.id) then
    return new;
  end if;

  select s.free_hive_limit into v_limit from public.quota_settings s where s.id;
  if v_limit is null then
    return new;
  end if;

  select b.owner_id into v_owner from public.businesses b where b.id = new.business_id;
  if v_owner is null or public.has_active_entitlement(v_owner) then
    return new;
  end if;

  -- Aynı sahibin eş zamanlı iki isteği sınırı birlikte aşmasın.
  perform pg_advisory_xact_lock(hashtextextended('hives_quota:' || v_owner::text, 0));

  select count(*) into v_count
    from public.hives h
    join public.businesses b on b.id = h.business_id
   where b.owner_id = v_owner
     and h.id <> new.id
     and h.deleted_at is null
     and h.status = 'active';

  if v_count >= v_limit then
    raise exception 'Ücretsiz kovan sınırı (%) doldu', v_limit
      using errcode = 'BQ001';
  end if;
  return new;
end;
$$;

revoke execute on function public.hives_enforce_quota() from public, anon, authenticated;

create trigger hives_enforce_quota
  before insert or update on public.hives
  for each row execute function public.hives_enforce_quota();
