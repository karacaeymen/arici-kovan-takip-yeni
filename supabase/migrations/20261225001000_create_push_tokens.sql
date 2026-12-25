-- Push bildirim belirteçleri (TODO.md T5.5). Telefon, oturum açılınca Expo push belirtecini
-- `push-tokens` Edge Function'ıyla kaydeder; çıkışta siler. Hava uyarıları (T5.6) bu tablodan,
-- service_role ile okur.
--
-- Bir belirteç bir telefonu gösterir ve aynı anda tek hesaba bağlıdır (birincil anahtar): telefonda
-- hesap değişirse, yeni girişteki kayıt belirteci yeni hesaba taşır. Böylece çıkıştaki silme
-- bağlantısızlık yüzünden yapılamasa da önceki hesabın bildirimleri o telefona gitmez.
--
-- Erişim: kullanıcı yalnızca kendi belirteçlerini görür ve siler (RLS). Ekleme ve güncelleme
-- doğrudan yapılamaz; yalnızca `register_push_token` ile, `user_id` her zaman çağıranın kendisi
-- olacak şekilde yapılır. Kullanıcı silinince belirteçleri de silinir (`on delete cascade`, T6.5).

create table public.push_tokens (
  -- Expo push belirteci, ör. `ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]`.
  token text primary key
    constraint push_tokens_token_format
      check (token ~ '^Expo(nent)?PushToken\[[A-Za-z0-9_-]{1,200}\]$'),
  user_id uuid not null references auth.users (id) on delete cascade,
  platform text not null
    constraint push_tokens_platform check (platform in ('ios', 'android')),
  created_at timestamptz not null default now(),
  -- Son kayıt anı: uygulama her girişte yeniden kaydeder; uzun süre görülmeyen belirteç ölüdür.
  last_seen_at timestamptz not null default now()
);

create index push_tokens_user_id_idx on public.push_tokens (user_id);

alter table public.push_tokens enable row level security;

revoke all on public.push_tokens from public, anon, authenticated;
grant select, delete on public.push_tokens to authenticated;
grant select, insert, update, delete on public.push_tokens to service_role;

create policy push_tokens_select on public.push_tokens
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy push_tokens_delete on public.push_tokens
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- Belirteci çağıran kullanıcıya kaydeder; başka hesaptaysa bu hesaba taşır, son görülme anını
-- yeniler. `security definer`: başka hesaba ait satır RLS'e takılmadan güncellenebilsin diye.
create function public.register_push_token(p_token text, p_platform text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
begin
  if v_user is null then
    raise exception 'oturum gerekli' using errcode = '42501';
  end if;
  insert into public.push_tokens (token, user_id, platform)
  values (p_token, v_user, p_platform)
  on conflict (token) do update
    set user_id = excluded.user_id,
        platform = excluded.platform,
        last_seen_at = now();
end;
$$;

revoke all on function public.register_push_token(text, text) from public, anon;
grant execute on function public.register_push_token(text, text) to authenticated;
