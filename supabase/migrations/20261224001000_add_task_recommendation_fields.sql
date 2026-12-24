-- Kural görevlerinin öneri alanları (TODO.md T4.6; src/domain/entities/task.ts).
-- Kural motorunun önerisi görev olarak saklanırken konusu, önceliği, pencere sonu ve çevrilebilir
-- metni (başlık ve gerekçe: çeviri anahtarı + değişkenler) de saklanır; ekran metni `t()` ile
-- çevirir. Elle eklenen görevde bu alanlar boştur. Senkron fonksiyonları sütunları tablodan
-- okuduğu için (`sync_apply_changes`, `sync_changes_since`) başka değişiklik gerekmez.
--
-- Eski uygulama sürümü bu sütunları bilmediği için bir kural görevini güncellerse alanlar boş
-- gelir; bu yüzden kural görevinde zorunlu tutulmazlar (uygulama başlık anahtarına düşer).

alter table public.tasks
  add column kind text check (
    kind in ('inspection', 'treatment', 'feeding', 'harvest', 'queen', 'swarm', 'wintering', 'general')
  ),
  add column priority text check (priority in ('high', 'normal', 'low')),
  add column window_ends_on date,
  add column message jsonb check (
    message is null
    or (
      jsonb_typeof(message) = 'object'
      and jsonb_typeof(message -> 'title') = 'object'
      and jsonb_typeof(message -> 'title' -> 'key') = 'string'
    )
  ),
  add constraint tasks_window check (window_ends_on >= due_on),
  add constraint tasks_rule_fields check (
    source = 'rule' or (kind is null and priority is null and window_ends_on is null and message is null)
  );
