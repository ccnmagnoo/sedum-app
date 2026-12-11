// `pnpm design:contrast`: recomputes every declared text/background pair; fails below 4.5:1.
import { contrastReport } from '../src/theme/contrast';
import { minContrast } from '../src/theme/tokens';

const rows = contrastReport();
const out = process.stdout;
for (const r of rows) {
  out.write(`${r.ok ? 'ok  ' : 'FAIL'} ${r.scheme.padEnd(5)} ${r.fg.padEnd(10)} on ${r.bg.padEnd(11)} ${r.ratio.toFixed(2)}\n`);
}
for (const scheme of ['light', 'dark'] as const) {
  const worst = rows.filter((r) => r.scheme === scheme).sort((a, b) => a.ratio - b.ratio)[0];
  if (worst) out.write(`worst ${scheme}: ${worst.fg} on ${worst.bg} = ${worst.ratio.toFixed(2)}\n`);
}
const failed = rows.filter((r) => !r.ok);
if (failed.length > 0) {
  process.stderr.write(`${failed.length} pair(s) below ${minContrast.text}:1\n`);
  process.exit(1);
}
