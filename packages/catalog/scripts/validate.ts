// `pnpm --filter @sedum/catalog validate` (SPECS 7.1). Also checks that the generated index is up to date.
import { readFileSync } from 'node:fs';
import { climateFileSchema } from '../src/climate';
import { validateCatalog } from '../src/validate';
import { indexFile, listSpeciesFiles, renderIndex, speciesDir } from './generate-index';

const files = listSpeciesFiles().map((file) => ({ file, data: JSON.parse(readFileSync(new URL(file, speciesDir), 'utf8')) as unknown }));
const profiles = JSON.parse(readFileSync(new URL('../profiles.json', import.meta.url), 'utf8')) as unknown;
const { errors, species } = validateCatalog(profiles, files);

const climate = climateFileSchema.safeParse(JSON.parse(readFileSync(new URL('../climate-zones.json', import.meta.url), 'utf8')));
if (!climate.success) errors.push(...climate.error.issues.map((i) => `climate-zones.json ${i.path.join('.')}: ${i.message}`));

if (readFileSync(indexFile, 'utf8').replace(/\r\n/g, '\n') !== renderIndex(files.map((f) => f.file))) {
  errors.push('src/species.generated.ts is out of date: run `pnpm --filter @sedum/catalog generate`');
}
if (errors.length > 0) {
  process.stderr.write(`catalog: ${errors.length} error(s)\n  ${errors.join('\n  ')}\n`);
  process.exit(1);
}
const drafts = species.filter((s) => s.review_status === 'draft').length;
process.stdout.write(`catalog ok — ${species.length} species (${drafts} draft), ${Object.keys(climate.data ?? {}).length} climate zones\n`);
