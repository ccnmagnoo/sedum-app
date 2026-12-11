// Regenerates packages/engine/test/fixtures/golden.json from the Python ground truth (SPECS 6.10).
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'packages/engine/test/fixtures/golden.json');
const ref = join(root, 'reference/watering_reference.py');
mkdirSync(dirname(out), { recursive: true });

// On Windows "python3" may be a Store alias that is not a real interpreter: probe first.
const works = (py) => {
  const v = spawnSync(py, ['--version'], { encoding: 'utf8' });
  return !v.error && v.status === 0 && /Python 3\./.test(`${v.stdout}${v.stderr}`);
};
for (const py of ['python3', 'python', 'py']) {
  if (!works(py)) continue;
  const r = spawnSync(py, ['-I', ref, '--dump-fixtures', out], { stdio: 'inherit' });
  process.exit(r.status ?? 1);
}
process.stderr.write('Python 3 not found (tried python3, python).\n');
process.exit(1);
