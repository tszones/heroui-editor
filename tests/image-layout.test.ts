import { describe, expect, test } from 'bun:test';
import {
  imageFigure,
  readImageAlign,
  readImageLayout,
  readImageWidth,
} from '../src/image-layout.ts';
import {
  pullToSnap,
  resist,
  resizeSides,
  resizeTo,
  smallestPercent,
  stepWidth,
} from '../src/image-resize-math.ts';

describe('saved layout', () => {
  test('keeps percentages between 5 and 100 with one decimal', () => {
    expect(readImageWidth(60)).toBe(60);
    expect(readImageWidth('43.74')).toBe(43.7);
    expect(readImageWidth(2)).toBe(5);
    expect(readImageWidth(180)).toBe(100);
    expect(readImageWidth('wide')).toBe('wide');
    expect(readImageWidth('full')).toBe('full');
  });

  test('drops anything that is not a width or an alignment', () => {
    for (const value of ['', ' ', 'huge', 0, -5, Number.NaN, null, {}, true])
      expect(readImageWidth(value)).toBeUndefined();
    for (const value of ['left', 'justify', '', 1])
      expect(readImageAlign(value)).toBeUndefined();
  });

  test('drops links that could run code', () => {
    for (const link of [
      'javascript:alert(1)',
      ' JaVaScRiPt:alert(1)',
      'java\nscript:alert(1)',
      'data:text/html,<script>1</script>',
      'vbscript:x',
    ])
      expect(readImageLayout({ link })).toEqual({});
    expect(readImageLayout({ link: 'https://example.com/a' })).toEqual({
      link: 'https://example.com/a',
    });
  });

  test('an image without layout writes nothing to the page', () => {
    expect(imageFigure({})).toEqual({
      attributes: {
        'data-image-width': undefined,
        'data-image-align': undefined,
      },
      style: { '--image-width': undefined, '--image-natural': undefined },
    });
  });
});

describe('resizing', () => {
  const bounds = { column: 800 };

  test('the pull of a quarter is continuous and never goes backwards', () => {
    let last = pullToSnap(0, 800);
    for (let width = 0; width <= 800; width += 0.25) {
      const next = pullToSnap(width, 800);
      expect(next).toBeGreaterThanOrEqual(last - 1e-9);
      expect(next - last).toBeLessThan(0.5);
      expect(Math.abs(next - width)).toBeLessThanOrEqual(6);
      last = next;
    }
    expect(pullToSnap(405, 800)).toBe(400);
    expect(pullToSnap(420, 800)).toBe(420);
  });

  test('stops at the text width and at a width one can still grab', () => {
    expect(resizeTo(900, bounds)).toEqual({
      percent: 100,
      snapped: true,
      beyond: 100,
    });
    const smallest = resizeTo(-50, bounds);
    expect(smallest.percent).toBe(smallestPercent(bounds));
    expect(smallest.beyond).toBeLessThan(0);
    expect((smallest.percent * 800) / 100).toBeGreaterThanOrEqual(48);
  });

  test('a narrow screen stops at the width that shows there', () => {
    const phone = { column: 320, floor: 192 };
    expect(smallestPercent(phone)).toBe(60);
    expect(resizeTo(100, phone).percent).toBe(60);
    expect(smallestPercent({ column: 40, floor: 40 })).toBe(100);
  });

  test('the grip resists more the further it is pulled', () => {
    expect(resist(0)).toBe(0);
    expect(resist(20)).toBeGreaterThan(resist(5));
    expect(resist(10_000)).toBeLessThanOrEqual(10);
    expect(resist(-20)).toBe(-resist(20));
  });

  test('keys step by one, by ten, and to both ends', () => {
    const ltr = { rtl: false, smallest: 6 };
    expect(stepWidth('ArrowRight', 43.7, ltr)).toBe(44);
    expect(stepWidth('ArrowLeft', 43.7, ltr)).toBe(43);
    expect(stepWidth('ArrowRight', 43, { ...ltr, rtl: true })).toBe(42);
    expect(stepWidth('PageUp', 43.7, ltr)).toBe(50);
    expect(stepWidth('PageDown', 50, ltr)).toBe(40);
    expect(stepWidth('Home', 50, ltr)).toBe(6);
    expect(stepWidth('End', 50, ltr)).toBe(100);
    expect(stepWidth('ArrowUp', 100, ltr)).toBe(100);
    expect(stepWidth('a', 50, ltr)).toBeUndefined();
  });

  test('only sides that follow the pointer can be dragged', () => {
    expect(resizeSides('center', false)).toEqual(['start', 'end']);
    expect(resizeSides('start', true)).toEqual(['end']);
    expect(resizeSides('end', false)).toEqual(['start']);
    expect(resizeSides(undefined, true)).toEqual(['start', 'end']);
    expect(resizeSides(undefined, false)).toEqual(['end']);
  });
});
