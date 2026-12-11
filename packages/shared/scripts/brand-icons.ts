// Generates the app icon, Android adaptive layers, splash mark and favicon from the shared mark geometry
// (SPECS 19.11). Run: pnpm --filter @sedum/shared brand:icons [--preview <dir>]
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { MARK_COLORS, markSvg } from '../src/logo';

const previewIndex = process.argv.indexOf('--preview');
const assets = previewIndex > 0 ? (process.argv[previewIndex + 1] ?? '.') : new URL('../../../apps/mobile/assets/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const docs = new URL('../../../docs/brand/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

async function png(name: string, svg: string): Promise<void> {
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(`${assets}/${name}`);
  process.stdout.write(`  ${name}\n`);
}

const transparent = null;
await png('icon.png', markSvg({ size: 1024, scale: 0.74 }));
// Android adaptive icon: 108 dp canvas, 66 dp safe zone → keep the rosette at ~58 %.
await png('android-icon-foreground.png', markSvg({ size: 1024, scale: 0.58, background: transparent }));
await png('android-icon-background.png', `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="${MARK_COLORS.canvas}"/></svg>`);
await png('android-icon-monochrome.png', markSvg({ size: 1024, scale: 0.58, background: transparent, monochrome: 'white' }));
await png('splash-icon.png', markSvg({ size: 512, scale: 1, background: transparent }));
await png('favicon.png', markSvg({ size: 48, scale: 0.9 }));

if (previewIndex < 0) {
  mkdirSync(docs, { recursive: true });
  writeFileSync(`${docs}/mark.svg`, `${markSvg({ size: 512, scale: 0.8, background: transparent })}\n`);
  writeFileSync(`${docs}/mark-monochrome.svg`, `${markSvg({ size: 512, scale: 0.8, background: transparent, monochrome: MARK_COLORS.deep })}\n`);
  process.stdout.write('  docs/brand/mark.svg, mark-monochrome.svg\n');
}
