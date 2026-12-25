import { calendarDateOf } from '../shared/timestamps';

// CSV biçimleme (TODO.md T6.6): saf, yan etkisiz. Satırlar ve sütunlar dışarıdan gelir; dosya
// yazma ve paylaşım `src/services/export/CsvExportService.ts`'tedir.
//
// Varsayılan biçim Türkçe Excel'e göredir: ayıraç `;`, ondalık `,`, başta UTF-8 BOM (Excel BOM
// olmadan ğ/ş/ı harflerini bozuk gösterir), satır sonu CRLF (RFC 4180).

/** Bir hücrenin değeri; `null` ve `undefined` boş hücre olur. */
export type CsvCell = string | number | null | undefined;

export interface CsvColumn<T> {
  header: string;
  value: (row: T) => CsvCell;
}

export interface CsvOptions {
  delimiter: ',' | ';' | '\t';
  decimalSeparator: '.' | ',';
  /** Metnin başına UTF-8 BOM (`\uFEFF`) eklenir. */
  bom: boolean;
}

/** Türkçe Excel'in çift tıklamayla doğru açtığı biçim. */
export const TR_EXCEL_CSV: CsvOptions = { delimiter: ';', decimalSeparator: ',', bom: true };

const LINE_BREAK = '\r\n';

/**
 * Excel/Sheets bu karakterlerle başlayan hücreyi formül sayar (CSV enjeksiyonu). Kullanıcının
 * yazdığı metin (not, ad) bunlarla başlıyorsa başına `'` konur; sayılar etkilenmez.
 */
const FORMULA_START = /^[=+\-@\t\r]/;

function formatNumber(value: number, options: CsvOptions): string {
  if (!Number.isFinite(value)) return '';
  const text = String(value);
  return options.decimalSeparator === ',' ? text.replace('.', ',') : text;
}

/** Tek hücrenin CSV metni: gerekirse tırnaklanır, içteki `"` ikilenir. */
export function formatCsvCell(cell: CsvCell, options: CsvOptions = TR_EXCEL_CSV): string {
  if (cell === null || cell === undefined) return '';
  const text =
    typeof cell === 'number'
      ? formatNumber(cell, options)
      : FORMULA_START.test(cell)
        ? `'${cell}`
        : cell;
  const needsQuotes =
    text.includes(options.delimiter) ||
    text.includes('"') ||
    text.includes('\n') ||
    text.includes('\r');
  return needsQuotes ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Başlık satırı + her kayıt için bir satır. Kayıt yoksa yalnızca başlık satırı döner. */
export function toCsv<T>(
  rows: readonly T[],
  columns: readonly CsvColumn<T>[],
  options: CsvOptions = TR_EXCEL_CSV,
): string {
  const line = (cells: readonly CsvCell[]) =>
    cells.map((cell) => formatCsvCell(cell, options)).join(options.delimiter);
  const lines = [
    line(columns.map((column) => column.header)),
    ...rows.map((row) => line(columns.map((column) => column.value(row)))),
  ];
  return (options.bom ? '\uFEFF' : '') + lines.join(LINE_BREAK) + LINE_BREAK;
}

const pad = (value: number) => String(value).padStart(2, '0');

/** Zaman damgasını cihazın yerel saatinde `YYYY-MM-DD HH:mm` yazar (Excel tarih-saat olarak tanır). */
export function formatCsvDateTime(timestamp: string): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return timestamp;
  return `${calendarDateOf(date)} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const TURKISH_ASCII: Record<string, string> = {
  ç: 'c',
  ğ: 'g',
  ı: 'i',
  ö: 'o',
  ş: 's',
  ü: 'u',
  Ç: 'c',
  Ğ: 'g',
  İ: 'i',
  Ö: 'o',
  Ş: 's',
  Ü: 'u',
};

/**
 * Dosya adı: `arici-kovan-denetimler-2026-12-25.csv`. Türkçe harfler ve boşluklar sadeleşir;
 * bazı paylaşım hedefleri (e-posta, Drive) ASCII olmayan adları bozar.
 */
export function csvFileName(name: string, day: string): string {
  const slug = name
    .replace(/[çğıöşüÇĞİÖŞÜ]/g, (c) => TURKISH_ASCII[c] ?? c)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${slug || 'veri'}-${day}.csv`;
}
