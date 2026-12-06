import { z } from 'zod';

/**
 * Zaman damgası: saat dilimi bilgisi içeren ISO 8601 metni (ör. `2026-10-29T10:00:00Z`).
 * SQLite'ta metin olarak saklanır, senkronda olduğu gibi taşınır.
 */
export const timestampSchema = z.iso.datetime({ offset: true, error: 'Geçersiz zaman damgası' });

/** Takvim günü: `YYYY-MM-DD` (ör. ilaçlama başlangıcı, görev tarihi). */
export const calendarDateSchema = z.iso.date({ error: 'Geçersiz tarih' });

export type Timestamp = z.infer<typeof timestampSchema>;
export type CalendarDate = z.infer<typeof calendarDateSchema>;

/** İki zaman damgasını karşılaştırır; farklı saat dilimlerinde de doğru sonuç verir. */
export function compareTimestamps(a: Timestamp, b: Timestamp): number {
  return Date.parse(a) - Date.parse(b);
}

/** İki takvim gününü karşılaştırır (`YYYY-MM-DD` metinleri sözlük sırasıyla sıralanır). */
export function compareCalendarDates(a: CalendarDate, b: CalendarDate): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

const pad = (value: number, length = 2) => String(value).padStart(length, '0');

/** Anın cihazın yerel saatine göre takvim günü (ör. "bugün" = `calendarDateOf(clock.now())`). */
export function calendarDateOf(date: Date): CalendarDate {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Kullanıcının yazdığı `GG.AA.YYYY` tarihini takvim gününe çevirir (`/` ve `-` ayıracı da olur,
 * gün ve ay tek haneli yazılabilir). Var olmayan gün (31.02) ya da tanınmayan biçim `null`.
 */
export function parseDisplayDate(text: string): CalendarDate | null {
  const match = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(text.trim());
  if (!match) return null;
  const [day, month, year] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1) return null;
  if (date.getUTCDate() !== day) return null;
  return `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
}
