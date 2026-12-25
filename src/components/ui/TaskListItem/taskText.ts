import { t, type TranslationKey } from '../../../i18n';
import { formatCalendarDate, formatDecimal } from '../../../lib/format';

// Görevin ekrandaki metinleri (TODO.md T4.7). Kural görevinin başlığı ve gerekçesi çeviri anahtarı
// ve değişkenleriyle saklanır; değişkenlerdeki takvim günü ve ondalık sayı Türkçe biçimde yazılır.

interface TaskMessageText {
  key: string;
  params: Record<string, string | number>;
}

/** Ekranda gösterilen görev; takvim servisinin görevleri (`AgendaTask`) bu biçime uyar. */
export interface TaskSummary {
  id: string;
  /** Elle yazılan başlık ya da başlığın çeviri anahtarı. */
  title: string;
  message: { title: TaskMessageText; reason: TaskMessageText | null } | null;
  kind: string | null;
  priority: 'high' | 'normal' | 'low' | null;
  status: 'pending' | 'done' | 'snoozed' | 'dismissed';
  /** Takvimde göründüğü gün (`YYYY-MM-DD`). */
  day: string;
  overdue: boolean;
  apiaryName: string | null;
  hiveNumber: number | null;
}

function messageText({ key, params }: TaskMessageText): string {
  const values = Object.entries(params).map(([name, value]) => [
    name,
    typeof value === 'number' ? formatDecimal(value) : formatCalendarDate(value),
  ]);
  return t(key as TranslationKey, Object.fromEntries(values));
}

/** Görevin başlığı; metni olmayan görevde `title` (anahtarsa çevrilir). */
export const taskTitle = ({ message, title }: Pick<TaskSummary, 'message' | 'title'>) =>
  message ? messageText(message.title) : t(title as TranslationKey);

/** Önerinin gerekçesi; yoksa `null`. */
export const taskReason = ({ message }: Pick<TaskSummary, 'message'>) =>
  message?.reason ? messageText(message.reason) : null;

/** Görevin ait olduğu yer: "Yayla · Kovan 7"; işletme görevinde `null`. */
export const taskPlace = ({ apiaryName, hiveNumber }: TaskSummary) =>
  [apiaryName, hiveNumber !== null && t('calendar.task.hive', { number: hiveNumber })]
    .filter(Boolean)
    .join(' · ') || null;
