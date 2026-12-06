// Görüntüleme biçimlendiricileri (TODO.md T0.8). Bileşenler yalnızca bu dosyayı `lib`'den import
// edebilir; burada saf, yan etkisiz fonksiyonlar durur.

/** Geçen sürenin gösterim birimi: "az önce", "5 dk önce", "2 sa önce", "3 gün önce". */
export interface Elapsed {
  unit: 'justNow' | 'minutes' | 'hours' | 'days';
  value: number;
}

/** `from` ile `now` arasındaki süre, en büyük uygun birimle (gelecek tarih "az önce" sayılır). */
export function elapsedSince(from: string, now: Date): Elapsed {
  const minutes = Math.floor((now.getTime() - Date.parse(from)) / 60_000);
  if (!(minutes >= 1)) return { unit: 'justNow', value: 0 };
  if (minutes < 60) return { unit: 'minutes', value: minutes };
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return { unit: 'hours', value: hours };
  return { unit: 'days', value: Math.floor(hours / 24) };
}

/** Takvim gününü (`YYYY-MM-DD`) Türkçe düzende yazar: `2025-05-12` → "12.05.2025". */
export function formatCalendarDate(date: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  return match ? `${match[3]}.${match[2]}.${match[1]}` : date;
}

/** Ondalık sayıyı Türkçe biçimde (virgülle) yazar: 39.9334 → "39,9334". */
export function formatDecimal(value: number): string {
  return String(value).replace('.', ',');
}
