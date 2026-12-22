import { describe, expect, test } from 'bun:test';
import { fileURLToPath } from 'node:url';
import { accentEdit, parseOklch } from '../site/lib/theme-editor.ts';
import { luminance } from '../site/lib/theme-label.ts';
import { resolveCatalog } from '../site/lib/theme-strips.ts';

const of = (value = '') => {
  const color = parseOklch(value);
  if (!color) throw new Error(`not OKLCH: ${value}`);
  return luminance(color.l, color.c, color.h) + 0.05;
};

describe('accent labels', () => {
  test('every hue and lightness gets a label at 4.5:1', () => {
    for (const mode of ['light', 'dark'] as const)
      for (let hue = 0; hue < 360; hue += 10)
        for (let light = 0.4; light <= 0.85; light += 0.05) {
          const edit = accentEdit(mode, hue, 0.18, light);
          const fill = of(edit['--accent']);
          const ink = of(edit['--accent-foreground']);
          const ratio = Math.max(fill, ink) / Math.min(fill, ink);
          expect(ratio, `${hue} ${light}`).toBeGreaterThanOrEqual(4.5);
        }
  });

  test('the default blue keeps its white label in light mode', () => {
    const edit = accentEdit('light', 253.83, 0.177, 0.55);
    expect(edit['--accent']).toBe('oklch(0.55 0.177 253.83)');
    expect(edit['--accent-foreground']).toBe('oklch(0.99 0 0)');
  });
});

test('Glass resolves to its own accent, not the default blue', () => {
  const { values } = resolveCatalog(
    fileURLToPath(new URL('..', import.meta.url))
  );
  // The open-source export builds without the licensed themes.
  if (!values.glass) return;
  expect(values.glass.light['--accent']).not.toBe(
    values.default?.light['--accent']
  );
});
