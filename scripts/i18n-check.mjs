// `pnpm i18n:check` (SPECS 11): fails if a key is missing in any language, a key is unused, a value is
// empty, a plural lacks its `_other` form, or interpolation variables differ between languages.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const mobile = join(root, 'apps/mobile');
const localesDir = join(mobile, 'src/i18n/locales');
const LANGS = ['es', 'en', 'pt-BR'];
const PLURAL = /_(zero|one|two|few|many|other)$/;
const errors = [];

function flatten(obj, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === 'object') flatten(v, key, out);
    else out[key] = v;
  }
  return out;
}

/** lang -> Map(baseKey "ns:path" -> { forms: Map(fullKey -> value) }) */
const catalogs = {};
for (const lang of LANGS) {
  const map = new Map();
  for (const file of readdirSync(join(localesDir, lang)).filter((f) => f.endsWith('.json'))) {
    const ns = file.replace(/\.json$/, '');
    const flat = flatten(JSON.parse(readFileSync(join(localesDir, lang, file), 'utf8')));
    for (const [k, v] of Object.entries(flat)) {
      if (typeof v !== 'string' || v.trim() === '') errors.push(`${lang} ${ns}:${k} is empty or not a string`);
      const base = `${ns}:${k.replace(PLURAL, '')}`;
      if (!map.has(base)) map.set(base, new Map());
      map.get(base).set(k, String(v));
    }
  }
  catalogs[lang] = map;
}

const vars = (s) => [...new Set([...s.matchAll(/{{\s*(\w+)\s*}}/g)].map((m) => m[1]))].sort().join(',');
const allBases = new Set(LANGS.flatMap((l) => [...catalogs[l].keys()]));
for (const base of allBases) {
  const perLang = LANGS.map((l) => [l, catalogs[l].get(base)]);
  for (const [l, forms] of perLang) if (!forms) errors.push(`missing in ${l}: ${base}`);
  const present = perLang.filter(([, f]) => f);
  for (const [l, forms] of present) {
    const isPlural = [...forms.keys()].some((k) => PLURAL.test(k));
    if (isPlural && ![...forms.keys()].some((k) => k.endsWith('_other'))) errors.push(`${l} ${base}: plural without _other`);
  }
  const varSets = new Set(present.map(([, f]) => vars([...f.values()].join(' '))));
  if (varSets.size > 1) errors.push(`interpolation variables differ across languages: ${base}`);
}

// Unused keys: a key is used when its path appears as a string literal, or under a template-literal prefix.
function sources(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (name === 'node_modules' || name.startsWith('.')) continue;
    if (statSync(p).isDirectory()) sources(p, out);
    else if (/\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) && !name.endsWith('.d.ts')) out.push(p);
  }
  return out;
}
const code = [join(mobile, 'app'), join(mobile, 'src')].flatMap((d) => sources(d)).map((f) => readFileSync(f, 'utf8')).join('\n');
const literals = new Set([...code.matchAll(/['"]([\w.:-]+)['"]/g)].map((m) => m[1]));
const prefixes = [...code.matchAll(/`([\w.:-]+)\$\{/g)].map((m) => m[1]);
for (const base of allBases) {
  const [ns, path] = base.split(/:(.*)/s);
  const used =
    literals.has(path) ||
    literals.has(base) ||
    prefixes.some((p) => path.startsWith(p) || base.startsWith(p) || (p.endsWith(':') && ns === p.slice(0, -1)));
  if (!used) errors.push(`unused key: ${base}`);
}

if (errors.length) {
  process.stderr.write(`i18n:check failed (${errors.length}):\n  ${errors.join('\n  ')}\n`);
  process.exit(1);
}
process.stdout.write(`i18n:check ok — ${allBases.size} keys × ${LANGS.length} languages\n`);
