import { describe, expect, it } from 'vitest';
import { contrastRatio, contrastReport } from '../src/theme/contrast';
import { colors, withAlpha } from '../src/theme/tokens';

describe('design tokens contrast (SPECS 19.3)', () => {
  it('computes WCAG ratios', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#2A2A26', '#F7F4EE')).toBeCloseTo(13.12, 1);
  });
  it('every declared text pair is >= 4.5:1', () => {
    const failed = contrastReport().filter((r) => !r.ok);
    expect(failed).toEqual([]);
  });
  it('matches the documented worst cases', () => {
    const rows = contrastReport();
    const find = (s: string, fg: string, bg: string) => rows.find((r) => r.scheme === s && r.fg === fg && r.bg === bg)?.ratio;
    expect(find('light', 'ochre', 'surface2')).toBeCloseTo(4.67, 1);
    expect(find('dark', 'rose', 'surface2')).toBeCloseTo(6.37, 1);
  });
  it('builds the hairline from ink', () => {
    expect(colors('light').hairline).toBe(withAlpha('#2A2A26', 0.08));
  });
});
