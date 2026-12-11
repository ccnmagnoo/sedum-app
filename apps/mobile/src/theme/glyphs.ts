/**
 * Original line glyphs (SPECS 19.6): 24 × 24 grid, 1.5 px stroke, round caps and joins. Drawn for Sedum, no
 * third-party icon set, so there is no license to track. Each glyph is a list of path strings.
 */

const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

/** Space icons (REQ-PLANT-06): orientation in Today and in the spaces list. */
export const SPACE_GLYPHS = {
  living: ['M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3', 'M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v4a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z', 'M6 18v2M18 18v2'],
  bedroom: ['M3 5v15M3 16h18v4', 'M21 16v-3a3 3 0 0 0-3-3h-7v6', circle(7, 12.5, 1.75)],
  kitchen: ['M5 10h14v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z', 'M2.5 11.5H5M19 11.5h2.5', 'M9 7h6M12 7v3', 'M9 3.5c0 1 1 1 1 2M14 3.5c0 1 1 1 1 2'],
  bathroom: ['M3 12h18v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5z', 'M6 12V6.5A2.5 2.5 0 0 1 10.3 5', 'M7 19l-1 2M17 19l1 2'],
  office: ['M5 15V7a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v8', 'M3 18h18', 'M10 15h4'],
  window: ['M5 4h14v15H5z', 'M12 4v15M5 11.5h14', 'M3 21h18'],
  balcony: ['M3 11h18M3 20h18', 'M4 11v9M8 11v9M12 11v9M16 11v9M20 11v9', 'M12 8V4M12 6l2-2M12 7l-2-2'],
  garden: [circle(12, 8, 3), 'M12 2.5v.5M6.5 8H6M18 8h-.5M8.1 4.1l.4.4M15.9 4.1l-.4.4', 'M3 15h18', 'M6 18.5h12M9 21.5h6'],
  entrance: ['M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17', 'M3 21h18', 'M14.5 12.5v.01'],
  shelf: ['M4 3v18M20 3v18', 'M4 9h16M4 15h16', 'M7 9V6.5h3V9', 'M13.5 15v-3.5M16 15v-3.5'],
  other: ['M5 19c0-8 5-13 14-14 0 9-5 14-13 14z', 'M5 19l8-8'],
} as const satisfies Record<string, readonly string[]>;

export type SpaceGlyph = keyof typeof SPACE_GLYPHS;
export const SPACE_GLYPH_KEYS = Object.keys(SPACE_GLYPHS) as SpaceGlyph[];

/** Plant type glyphs (SPECS 19.6: rosette, cactus, fern, tropical foliage, trailing, …). */
export const PLANT_GLYPHS = {
  rosette: [
    circle(12, 12, 2),
    'M12 10c-1.6-1.4-1.8-4.2 0-6.5 1.8 2.3 1.6 5.1 0 6.5z',
    'M13.9 11.4c.4-2.1 2.6-3.8 5.5-3.6-.6 2.9-3.1 4.2-5.5 3.6z',
    'M13.2 13.7c2 .9 2.9 3.5 1.7 6.1-2.4-1.5-3-4.1-1.7-6.1z',
    'M10.8 13.7c1.3 2 .7 4.6-1.7 6.1-1.2-2.6-.3-5.2 1.7-6.1z',
    'M10.1 11.4c-2.4.6-4.9-.7-5.5-3.6 2.9-.2 5.1 1.5 5.5 3.6z',
  ],
  spiky: ['M12 21c-1.5-5-1.5-11 0-17 1.5 6 1.5 12 0 17z', 'M11 21c-4-3-6-7-6-12 3 3 5 7 6 12z', 'M13 21c4-3 6-7 6-12-3 3-5 7-6 12z', 'M7 21h10'],
  jade: ['M12 21v-8M12 16l-3-3M12 14l3-3', circle(7.5, 11.5, 2), circle(16.5, 9.5, 2), circle(12, 7, 2.2), 'M8 21h8'],
  cactus: ['M10 21V6a2 2 0 0 1 4 0v15', 'M10 14H8a2 2 0 0 1-2-2V9', 'M14 12h2a2 2 0 0 0 2-2V8', 'M7 21h10'],
  trailing: ['M12 2v2.5', 'M6 4.5h12l-1.5 4.5h-9z', 'M8.5 9c-.5 3.5-2 6-2 10.5', 'M12 9v8', 'M15.5 9c.5 3 2 5 2 8', circle(6.6, 14, 1), circle(6.5, 19.5, 1), circle(12, 13.5, 1), circle(12, 17.5, 1), circle(17.4, 13.5, 1), circle(17.5, 17.5, 1)],
  sword: ['M11 21c0-6 .3-12 1.5-17 1 5 1.2 11 .5 17', 'M9.5 21c-1-4-2-8-4-11 3 1 4.5 5 5 11', 'M15 21c.5-4 2-8 4-10-.5 4-1.5 7-2.5 10', 'M6 21h12'],
  foliage: ['M12 21v-6', 'M12 15c-5 0-8-3-8-7 0-3 3-5 5-4 1 .5 2 1.5 3 3 1-1.5 2-2.5 3-3 2-1 5 1 5 4 0 4-3 7-8 7z', 'M12 15v-6', 'M12 12.5l-3-2.5M12 12.5l3-2.5'],
  fern: ['M12 21V4', 'M12 7.5l-2.5-2M12 7.5l2.5-2M12 11.5l-4-3M12 11.5l4-3M12 15.5l-5-3.5M12 15.5l5-3.5M12 19.5l-4-2.5M12 19.5l4-2.5'],
  sprout: ['M12 21v-8', 'M12 13c0-4-3-6-7-6 0 4 3 6 7 6z', 'M12 11c0-3 2-5 6-5 0 3-2 5-6 5z'],
} as const satisfies Record<string, readonly string[]>;

export type PlantGlyph = keyof typeof PLANT_GLYPHS;
export const PLANT_GLYPH_KEYS = Object.keys(PLANT_GLYPHS) as PlantGlyph[];
