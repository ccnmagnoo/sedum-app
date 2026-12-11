import { SPACE_GLYPH_KEYS, type SpaceGlyph } from '@/theme/glyphs';

/** Words (es, en, pt) that suggest an icon for a new space; the user can always change it. */
const KEYWORDS: readonly (readonly [SpaceGlyph, readonly string[]])[] = [
  ['bathroom', ['bano', 'baño', 'bath', 'banheiro', 'ducha', 'shower', 'lavabo']],
  ['kitchen', ['cocina', 'kitchen', 'cozinha', 'comedor', 'dining', 'jantar']],
  ['bedroom', ['dormitorio', 'pieza', 'habitacion', 'recamara', 'cuarto', 'bedroom', 'quarto', 'cama']],
  ['office', ['oficina', 'escritorio', 'estudio', 'office', 'desk', 'study', 'trabajo', 'escritorio']],
  ['balcony', ['balcon', 'balcony', 'varanda', 'sacada']],
  ['garden', ['jardin', 'garden', 'jardim', 'terraza', 'terrace', 'patio', 'quintal', 'huerto', 'yard', 'terraco']],
  ['window', ['ventana', 'window', 'janela', 'alfeizar', 'sill']],
  ['entrance', ['entrada', 'hall', 'entry', 'recibidor', 'pasillo', 'hallway', 'corredor']],
  ['shelf', ['repisa', 'estante', 'shelf', 'prateleira', 'librero', 'mueble']],
  ['living', ['sala', 'living', 'estar', 'salon', 'lounge', 'sofa']],
];

const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

/** Suggested icon for a space name, or "other" (a leaf). */
export function suggestSpaceIcon(name: string): SpaceGlyph {
  const words = fold(name).split(/[^a-z]+/).filter(Boolean);
  for (const [icon, keys] of KEYWORDS) {
    if (keys.some((k) => words.includes(fold(k)))) return icon;
  }
  return 'other';
}

/** Stored value → glyph; anything unknown (older rows, null) falls back to a suggestion from the name. */
export function spaceIconOf(space: { name: string; icon: string | null }): SpaceGlyph {
  return space.icon && (SPACE_GLYPH_KEYS as string[]).includes(space.icon) ? (space.icon as SpaceGlyph) : suggestSpaceIcon(space.name);
}
