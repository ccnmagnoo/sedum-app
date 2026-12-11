// Exports tokens to docs/design/tokens.json for Figma (SPECS 19.12).
import { writeFileSync } from 'node:fs';
import { colors, fontFamily, layout, motion, radius, size, space, typeScale } from '../src/theme/tokens';

const data = { colors: { light: colors('light'), dark: colors('dark') }, space, layout, size, radius, fontFamily, typeScale, motion };
writeFileSync(new URL('../../../docs/design/tokens.json', import.meta.url), `${JSON.stringify(data, null, 2)}\n`);
