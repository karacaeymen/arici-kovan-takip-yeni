import {
  csvFileName,
  formatCsvCell,
  formatCsvDateTime,
  toCsv,
  TR_EXCEL_CSV,
  type CsvOptions,
} from './csv-format';

const PLAIN: CsvOptions = { delimiter: ',', decimalSeparator: '.', bom: false };

describe('formatCsvCell', () => {
  it.each([
    [null, ''],
    [undefined, ''],
    ['Kovan 1', 'Kovan 1'],
    [12, '12'],
    [1.5, '1,5'],
    [-3.25, '-3,25'],
    [Number.NaN, ''],
    ['a;b', '"a;b"'],
    ['"Sakin" koloni', '"""Sakin"" koloni"'],
    ['satır 1\nsatır 2', '"satır 1\nsatır 2"'],
    ['satır\r\n', '"satır\r\n"'],
  ])('Türkçe Excel biçiminde %j → %j', (cell, expected) => {
    expect(formatCsvCell(cell, TR_EXCEL_CSV)).toBe(expected);
  });

  it.each([
    ['=1+1', "'=1+1"],
    ['+90 555', "'+90 555"],
    ['-yazı', "'-yazı"],
    ['@SUM(A1)', "'@SUM(A1)"],
    ['\tsekme', "'\tsekme"],
  ])('formül gibi başlayan metni etkisizleştirir: %j', (cell, expected) => {
    expect(formatCsvCell(cell)).toBe(expected);
  });

  it('virgül ayıraçta ondalık nokta kalır, virgüllü metin tırnaklanır', () => {
    expect(formatCsvCell(2.5, PLAIN)).toBe('2.5');
    expect(formatCsvCell('a,b', PLAIN)).toBe('"a,b"');
    expect(formatCsvCell('a;b', PLAIN)).toBe('a;b');
  });

  it('ondalık virgül ile virgül ayıraç birlikteyse sayı tırnaklanır', () => {
    expect(formatCsvCell(2.5, { ...PLAIN, decimalSeparator: ',' })).toBe('"2,5"');
  });
});

describe('toCsv', () => {
  const columns = [
    { header: 'No', value: (row: { no: number; note: string | null }) => row.no },
    { header: 'Not', value: (row: { no: number; note: string | null }) => row.note },
  ];

  it('BOM, başlık satırı, ayraç ve CRLF ile yazar', () => {
    const csv = toCsv(
      [
        { no: 1, note: 'güçlü; sakin' },
        { no: 2, note: null },
      ],
      columns,
    );
    expect(csv).toBe('\uFEFFNo;Not\r\n1;"güçlü; sakin"\r\n2;\r\n');
  });

  it('kayıt yoksa yalnızca başlık satırı', () => {
    expect(toCsv([], columns, PLAIN)).toBe('No,Not\r\n');
  });
});

describe('formatCsvDateTime', () => {
  it('cihazın yerel saatiyle gün ve dakikayı yazar', () => {
    const local = new Date(2026, 4, 12, 9, 5, 42);
    expect(formatCsvDateTime(local.toISOString())).toBe('2026-05-12 09:05');
  });

  it('çözülemeyen değeri olduğu gibi bırakır', () => {
    expect(formatCsvDateTime('dün')).toBe('dün');
  });
});

describe('csvFileName', () => {
  it.each([
    ['Arıcı Kovan Denetimler', 'arici-kovan-denetimler-2026-12-25.csv'],
    ['İlaçlamalar', 'ilaclamalar-2026-12-25.csv'],
    ['  Bal / Sağım  ', 'bal-sagim-2026-12-25.csv'],
    ['???', 'veri-2026-12-25.csv'],
  ])('%j → %j', (name, expected) => {
    expect(csvFileName(name, '2026-12-25')).toBe(expected);
  });
});
