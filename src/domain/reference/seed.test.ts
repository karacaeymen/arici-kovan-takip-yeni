import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { z } from 'zod';

import { climateProfileSchema } from './climate-profile';
import { nectarFlowSchema } from './nectar-flow';
import { referenceCodeSchema } from './reference-fields';
import { treatmentProductSchema } from './treatment-product';

// Referans içerik seed'leri (TODO.md T4.2): her dosya tek bir referans tablosunu doldurur ve
// her satırın `data`'sı o tablonun domain şemasından geçer.

const ROOT = join(__dirname, '..', '..', '..');
const SEED_DIR = join(ROOT, 'supabase', 'seed', 'reference');

const SCHEMAS: Record<string, z.ZodType> = {
  climate_profiles: climateProfileSchema,
  nectar_flows: nectarFlowSchema,
  treatment_products: treatmentProductSchema,
};

interface SeedRow {
  table: string;
  code: string;
  sortOrder: number;
  data: Record<string, unknown>;
}

const unquote = (literal: string) => literal.replaceAll("''", "'");

/** Seed dosyasındaki deyimleri ve `reference_items` satırlarını okur. */
function readSeed(table: string) {
  const sql = readFileSync(join(SEED_DIR, `${table}.sql`), 'utf8');
  const code = sql.replace(/^--.*$/gm, '');
  const rows: SeedRow[] = [
    ...code.matchAll(/\(\s*'([^']*)',\s*'([^']*)',\s*(\d+),\s*'((?:[^']|'')*)'::jsonb\s*\)/g),
  ].map(([, rowTable, rowCode, sortOrder, json]) => ({
    table: rowTable!,
    code: rowCode!,
    sortOrder: Number(sortOrder),
    data: JSON.parse(unquote(json!)) as Record<string, unknown>,
  }));
  const deleted = /code not in \(([^)]*)\)/.exec(code)?.[1] ?? '';
  return {
    rows,
    jsonbLiterals: code.match(/::jsonb/g)?.length ?? 0,
    // Yazılan tablolar; metinler (JSON) atılarak, `on conflict … do update set` sayılmadan.
    targets: [
      ...code
        .replace(/'(?:[^']|'')*'/g, "''")
        .matchAll(/\b(?:insert\s+into|delete\s+from|(?<!do\s)update)\s+([\w.]+)/gi),
    ].map((m) => m[1]),
    manifest: [
      ...code.matchAll(/insert into public\.reference_tables \(name\)\s+values \('(\w+)'\)/g),
    ].map((m) => m[1]),
    tableFilters: [...code.matchAll(/table_name = '(\w+)'/g)].map((m) => m[1]),
    deletedCodes: [...deleted.matchAll(/'([^']*)'/g)].map((m) => m[1]),
  };
}

describe.each(Object.keys(SCHEMAS))('%s seed', (table) => {
  const seed = readSeed(table);
  const schema = SCHEMAS[table]!;

  it('her satır okunur ve tabloda en az bir satır var', () => {
    expect(seed.rows.length).toBeGreaterThan(0);
    expect(seed.rows).toHaveLength(seed.jsonbLiterals);
  });

  it('yalnızca kendi tablosunu doldurur', () => {
    expect(new Set(seed.targets)).toEqual(
      new Set(['public.reference_tables', 'public.reference_items']),
    );
    expect(seed.manifest).toEqual([table]);
    expect(new Set(seed.tableFilters)).toEqual(new Set([table]));
    expect(new Set(seed.rows.map((row) => row.table))).toEqual(new Set([table]));
  });

  it('kodlar tekil, küçük harfli ASCII snake_case; silme listesi satırlarla aynı', () => {
    const codes = seed.rows.map((row) => row.code);
    expect(new Set(codes).size).toBe(codes.length);
    for (const code of codes) expect(referenceCodeSchema.safeParse(code).success).toBe(true);
    expect(seed.deletedCodes).toEqual(codes);
  });

  it('sıra numaraları tekil ve artan', () => {
    const orders = seed.rows.map((row) => row.sortOrder);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
    expect(new Set(orders).size).toBe(orders.length);
  });

  it('her satırın içeriği domain şemasından geçer, bilinmeyen alan yok', () => {
    for (const row of seed.rows) {
      const result = schema.safeParse(row.data);
      if (!result.success) throw new Error(`${row.code}: ${result.error.message}`);
      expect(Object.keys(result.data as object).sort()).toEqual(Object.keys(row.data).sort());
    }
  });
});

describe('seed tabloları birbiriyle tutarlı', () => {
  const profiles = readSeed('climate_profiles').rows.map((row) => ({
    code: row.code,
    data: climateProfileSchema.parse(row.data),
  }));
  const provinces = profiles.flatMap((profile) => profile.data.provinces);
  const provinceNames = new Set(provinces.map((province) => province.name));

  it('81 ilin her biri tam olarak bir profile bağlı', () => {
    const plates = provinces.map((province) => province.plate).sort();
    const expected = Array.from({ length: 81 }, (_, i) => String(i + 1).padStart(2, '0'));
    expect(plates).toEqual(expected);
    expect(provinceNames.size).toBe(81);
  });

  it('nektar akışlarının yerleri var olan profil ve illerdir', () => {
    const profileCodes = new Set(profiles.map((profile) => profile.code));
    for (const row of readSeed('nectar_flows').rows) {
      const flow = nectarFlowSchema.parse(row.data);
      for (const code of flow.profileCodes)
        expect([row.code, profileCodes.has(code)]).toEqual([row.code, true]);
      for (const name of flow.provinces)
        expect([row.code, provinceNames.has(name)]).toEqual([row.code, true]);
    }
  });
});

describe('seed dosyaları docs/icerik CSV dosyalarından üretilir', () => {
  it('scripts/generate-reference-seeds.mjs --check geçer', () => {
    expect(() =>
      execFileSync(process.execPath, ['scripts/generate-reference-seeds.mjs', '--check'], {
        cwd: ROOT,
        stdio: 'pipe',
      }),
    ).not.toThrow();
  });
});
