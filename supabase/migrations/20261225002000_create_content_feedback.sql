-- İçerik geri bildirimi (TODO.md T4.3): arıcının "Bu öneri bölgemde farklı" bildirimi. Kural
-- önerileri ve referans içerik bölgeye göre ayarlanırken bu kayıtlara bakılır.
--
-- Kayıt `content-feedback` Edge Function'ı üzerinden, kullanıcının kendi JWT'siyle (RLS altında)
-- eklenir. Kullanıcı yalnızca kendi kaydını ekler ve okur; değiştiremez, silemez. Kullanıcı
-- silinince kayıtları da silinir (`on delete cascade`, hesap silme T6.5 buna dayanır).
--
-- Konum saklanmaz: bölge bilgisi yalnızca arılığın iklim profili kodudur (ör. `ic_anadolu`).
-- `id` istemcide üretilir; çevrimdışı kuyruktan tekrar gönderilen kayıt ikinci kez eklenmez.

create table public.content_feedback (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Neye geri bildirim verildiği: kural önerisi (`rule`, anahtar kural kimliği: `spring-check`)
  -- ya da referans içerik öğesi (`reference_item`, anahtar `tablo:kod`: `nectar_flows:kekik`).
  content_type text not null
    constraint content_feedback_content_type check (content_type in ('rule', 'reference_item')),
  content_key text not null
    constraint content_feedback_content_key_format check (
      (content_type = 'rule' and content_key ~ '^[a-z][a-z0-9]*(-[a-z0-9]+)*$'
        and char_length(content_key) <= 50)
      or (content_type = 'reference_item'
        and content_key ~ '^[a-z][a-z0-9_]{1,62}:[a-z][a-z0-9]*(_[a-z0-9]+)*$'
        and char_length(content_key) <= 114)
    ),
  -- Ne farklı: öneri bölgede daha erken/geç yapılıyor, bölgeye uymuyor ya da başka bir şey.
  reason text not null
    constraint content_feedback_reason check (
      reason in ('too_early', 'too_late', 'not_applicable', 'other')
    ),
  comment text
    constraint content_feedback_comment_length check (
      char_length(comment) between 1 and 500 and comment = btrim(comment)
    ),
  -- Arılığın iklim profili (referans kodu); bilinmiyorsa boş.
  climate_profile_code text
    constraint content_feedback_climate_profile_format check (
      climate_profile_code ~ '^[a-z][a-z0-9]*(_[a-z0-9]+)*$' and char_length(climate_profile_code) <= 50
    ),
  -- Uygulamanın öneride gösterdiği gün; referans öğesinde boş.
  suggested_on date,
  -- Arıcının bildirimi yaptığı an (telefon saati; çevrimdışı kuyrukta beklemiş olabilir).
  created_at timestamptz not null,
  -- Sunucuya ulaştığı an. Kullanıcı bu sütunu yazamaz (yalnızca diğer sütunlara insert yetkisi var).
  received_at timestamptz not null default now(),
  constraint content_feedback_created_not_future check (created_at <= received_at + interval '1 day')
);

create index content_feedback_user_id_idx on public.content_feedback (user_id);
create index content_feedback_content_idx on public.content_feedback (content_type, content_key);

alter table public.content_feedback enable row level security;

create policy content_feedback_select_own on public.content_feedback
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy content_feedback_insert_own on public.content_feedback
  for insert to authenticated
  with check (user_id = (select auth.uid()));

-- Güncelleme ve silme politikası yok: kullanıcı gönderdiği kaydı değiştiremez.
revoke all on public.content_feedback from public, anon, authenticated;
grant select on public.content_feedback to authenticated;
grant insert (id, user_id, content_type, content_key, reason, comment, climate_profile_code,
              suggested_on, created_at)
  on public.content_feedback to authenticated;
grant select, insert, update, delete on public.content_feedback to service_role;
