// Referans içerik seed'lerini (TODO.md T4.2) `docs/icerik/*.csv`'den üretir:
//   supabase/seed/reference/{climate_profiles,nectar_flows,treatment_products}.sql
//
//   node scripts/generate-reference-seeds.mjs          # dosyaları yazar
//   node scripts/generate-reference-seeds.mjs --check  # dosyalar CSV'lerle aynı değilse hata
//
// CSV'ler içeriğin aslıdır (Faruk derler; biçim `docs/icerik/README.md`'de). Seed elle
// düzenlenmez: CSV değişince bu betik çalıştırılır. Alanların şeması ve doğrulaması
// `src/domain/reference/*`'tadır; `src/domain/reference/seed.test.ts` üretilen her satırı
// şemayla doğrular ve dosyaların CSV'lerle aynı olduğunu bu betiğin `--check`'iyle denetler.

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const CSV_DIR = `${ROOT}docs/icerik/`;
const SEED_DIR = `${ROOT}supabase/seed/reference/`;

// --- CSV ---------------------------------------------------------------------------------------

/** RFC 4180 CSV: virgül ayıracı, çift tırnaklı hücre, hücre içinde `""`. İlk satır başlıktır. */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else if (ch !== '\r') cell += ch;
  }
  if (cell !== '' || row.length > 0) rows.push([...row, cell]);
  const [header, ...body] = rows;
  return body.map((cells, index) => {
    if (cells.length !== header.length) {
      throw new Error(
        `CSV satırı ${index + 2}: ${cells.length} hücre, ${header.length} bekleniyordu`,
      );
    }
    return Object.fromEntries(header.map((name, i) => [name, cells[i].trim()]));
  });
}

const readCsv = (name) => parseCsv(readFileSync(`${CSV_DIR}${name}`, 'utf8'));

// --- Hücre çevirileri ----------------------------------------------------------------------------

const text = (value) => (value === '' ? null : value);
const list = (value) => (value === '' ? [] : value.split(';').map((item) => item.trim()));

function int(value) {
  if (value === '') return null;
  if (!/^-?\d+$/.test(value)) throw new Error(`Tam sayı değil: "${value}"`);
  return Number(value);
}

function oneOf(value, mapping, column) {
  if (value === '') return null;
  if (!(value in mapping)) throw new Error(`${column}: tanınmayan değer "${value}"`);
  return mapping[value];
}

const reviewStatus = (value) =>
  oneOf(
    value,
    {
      kaynakta_dogrulandi: 'verified',
      ikincil_kaynak: 'secondary',
      uzman_onayi_gerekli: 'expert_review_required',
    },
    'durum',
  );

/** `1-3` → `[{ from: 1, to: 3 }]`, `7` → `[{ from: 7, to: 7 }]`, `6-7;8-10` → iki aralık. */
const monthRanges = (value) =>
  list(value).map((part) => {
    const [from, to = from] = part.split('-');
    return { from: int(from), to: int(to) };
  });

/** `28-42` → `{ min: 28, max: 42 }`, `42` → `{ min: 42, max: 42 }`, boş → `null`. */
function dayRange(value) {
  if (value === '') return null;
  const [min, max = min] = value.split('-');
  return { min: int(min), max: int(max) };
}

// --- Tablolar ------------------------------------------------------------------------------------

function climateProfiles() {
  const provinces = readCsv('il_profil_eslesmesi.csv');
  return readCsv('iklim_profilleri.csv').map((row) => ({
    code: row.code,
    data: {
      name: row.ad,
      regionDescription: row.kapsadigi_bolge,
      koppenClasses: list(row.koppen_siniflari),
      criticalSpringMonths: monthRanges(row.kritik_ilkbahar_aylari),
      firstInspectionMonth: int(row.ilk_denetim_ayi),
      mainFlowMonths: monthRanges(row.ana_akim_aylari),
      autumnCareStartMonth: int(row.sonbahar_bakimi_baslangic_ayi),
      winteringStartMonth: int(row.kislatma_baslangic_ayi),
      typicalLastFrostMonth: int(row.tipik_son_don_ayi),
      notes: text(row.notlar),
      provinces: provinces
        .filter((p) => p.profil_code === row.code)
        .sort((a, b) => a.plaka.localeCompare(b.plaka))
        .map((p) => ({
          plate: p.plaka,
          name: p.il,
          sources: list(p.kaynak),
          reviewStatus: reviewStatus(p.durum),
        })),
      sources: list(row.kaynak),
      reviewStatus: reviewStatus(row.durum),
    },
  }));
}

function nectarFlows() {
  return readCsv('nektar_akislari.csv').map((row) => {
    const places = list(row.profil_code_veya_il);
    return {
      code: row.code,
      data: {
        name: row.bitki_tr,
        scientificName: text(row.bitki_latince),
        resourceType: oneOf(
          row.kaynak_turu,
          { nektar: 'nectar', polen: 'pollen', salgi: 'honeydew' },
          'kaynak_turu',
        ),
        profileCodes: places.filter((place) => !place.startsWith('il:')),
        provinces: places.filter((place) => place.startsWith('il:')).map((p) => p.slice(3)),
        startMonth: int(row.baslangic_ayi),
        endMonth: int(row.bitis_ayi),
        importance: oneOf(row.onem, { yuksek: 'high', orta: 'medium', dusuk: 'low' }, 'onem'),
        honeyType: text(row.bal_tipi),
        sources: list(row.kaynak),
        reviewStatus: reviewStatus(row.durum),
      },
    };
  });
}

function treatmentProducts() {
  return readCsv('ilac_urunleri.csv').map((row) => ({
    code: row.code,
    data: {
      name: row.ticari_ad,
      activeIngredient: row.etken_madde,
      licenseHolder: row.firma,
      licenseNumber: text(row.tr_izin_no),
      licenseDate: text(row.tr_izin_tarihi),
      applicationMethod: row.uygulama_sekli,
      doseText: text(row.doz_metni),
      treatmentDays: dayRange(row.tedavi_suresi_gun),
      minOutdoorTempC: int(row.min_dis_sicaklik_c),
      maxOutdoorTempC: int(row.max_dis_sicaklik_c),
      usableWithHoneySupers: oneOf(
        row.ballikla_kullanilir,
        { evet: 'yes', hayir: 'no', etikete_bagli: 'per_label' },
        'ballikla_kullanilir',
      ),
      finishBeforeFlowDays: int(row.bal_akimindan_once_bitir_gun),
      withdrawalDays: int(row.arinma_suresi_gun),
      withdrawalNote: text(row.arinma_notu),
      prescriptionRequired: oneOf(
        row.recete_gerekli,
        { evet: true, hayir: false },
        'recete_gerekli',
      ),
      sources: list(row.kaynak),
      reviewStatus: reviewStatus(row.durum),
    },
  }));
}

// --- SQL -----------------------------------------------------------------------------------------

/** Tek satırlık JSON, `, ` ve `: ` ayıraçlarıyla (okunur fark için). */
function inline(value) {
  if (Array.isArray(value)) return `[${value.map(inline).join(', ')}]`;
  if (value !== null && typeof value === 'object') {
    const fields = Object.entries(value).map(([k, v]) => `${JSON.stringify(k)}: ${inline(v)}`);
    return `{${fields.join(', ')}}`;
  }
  return JSON.stringify(value);
}

/** Üst düzey her alan ayrı satırda; nesne listeleri (iller) öğe başına bir satır. */
function prettyData(data) {
  const lines = Object.entries(data).map(([key, value]) => {
    // Uzun nesne listeleri (ör. iller) öğe başına bir satır; kısa olanlar (ay aralıkları) tek satır.
    const isLongObjectList =
      Array.isArray(value) && typeof value[0] === 'object' && inline(value).length > 80;
    const rendered = isLongObjectList
      ? `[\n${value.map((v) => `      ${inline(v)}`).join(',\n')}\n    ]`
      : inline(value);
    return `    ${JSON.stringify(key)}: ${rendered}`;
  });
  return `{\n${lines.join(',\n')}\n  }`;
}

const sqlString = (value) => `'${value.replaceAll("'", "''")}'`;

function wrapList(items, indent) {
  const lines = [];
  let line = '';
  for (const item of items) {
    const next = line === '' ? item : `${line}, ${item}`;
    if (next.length + indent.length > 98 && line !== '') {
      lines.push(`${line},`);
      line = item;
    } else line = next;
  }
  lines.push(line);
  return lines.map((l) => `${indent}${l}`).join('\n');
}

function seedSql(table, description, rows) {
  const codes = new Set();
  for (const row of rows) {
    if (codes.has(row.code)) throw new Error(`${table}: kod iki kez geçiyor: ${row.code}`);
    codes.add(row.code);
  }
  const values = rows.map(
    (row, index) =>
      `  (${sqlString(table)}, ${sqlString(row.code)}, ${index + 1}, ${sqlString(prettyData(row.data))}::jsonb)`,
  );
  return `-- Referans içerik: ${description} (TODO.md T4.2).
-- ÜRETİLMİŞ DOSYA, elle düzenlenmez: kaynak docs/icerik/*.csv, üretim
-- \`node scripts/generate-reference-seeds.mjs\`. \`data\` alanlarının şeması ve doğrulaması
-- src/domain/reference/*.ts'tedir (src/domain/reference/seed.test.ts).
--
-- Tekrar çalıştırılabilir: tablo manifestte yoksa eklenir, seed'de olmayan kodlar silinir, yeni
-- satırlar eklenir, değişen satırlar güncellenir. Sürüm (reference_tables.version) değişiklik
-- olan her deyimde bir artar; hiçbir şey değişmezse artmaz.

insert into public.reference_tables (name)
values (${sqlString(table)})
on conflict (name) do nothing;

delete from public.reference_items
 where table_name = ${sqlString(table)}
   and code not in (
${wrapList([...codes].map(sqlString), '     ')}
   );

insert into public.reference_items as i (table_name, code, sort_order, data)
values
${values.join(',\n')}
on conflict (table_name, code) do update
   set sort_order = excluded.sort_order, data = excluded.data
 where i.sort_order is distinct from excluded.sort_order
    or i.data is distinct from excluded.data;
`;
}

const SEEDS = {
  'climate_profiles.sql': () =>
    seedSql('climate_profiles', 'iklim profilleri ve illerin profili', climateProfiles()),
  'nectar_flows.sql': () => seedSql('nectar_flows', 'nektar akışları', nectarFlows()),
  'treatment_products.sql': () =>
    seedSql('treatment_products', 'arı ilaçları (tavsiye değildir)', treatmentProducts()),
};

const check = process.argv.includes('--check');
const stale = [];
for (const [file, build] of Object.entries(SEEDS)) {
  const sql = build();
  const path = `${SEED_DIR}${file}`;
  if (!check) writeFileSync(path, sql);
  else if (readFileSync(path, 'utf8') !== sql) stale.push(file);
}
if (stale.length > 0) {
  console.error(
    `Seed dosyaları CSV'lerle aynı değil: ${stale.join(', ')}. ` +
      '`node scripts/generate-reference-seeds.mjs` ile yeniden üretin.',
  );
  process.exit(1);
}
