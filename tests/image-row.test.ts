import { describe, expect, test } from 'bun:test';
import { imageFigure, readImageLayout } from '../src/image-layout.ts';
import { rowAround, rowPlace, rowShares } from '../src/image-row-math.ts';
import { rowSizes, savedShares } from '../src/image-row-sizes.ts';

const sum = (values: readonly number[]) =>
  values.reduce((total, value) => total + value, 0);

describe('sharing a row', () => {
  test('rows are filled as evenly as possible', () => {
    expect([1, 2, 4, 5, 6, 7, 9].map(rowSizes)).toEqual([
      [1],
      [2],
      [4],
      [3, 2],
      [3, 3],
      [4, 3],
      [3, 3, 3],
    ]);
  });

  test('pictures are equally high', () => {
    const images = [
      { width: 1600, height: 900 },
      { width: 900, height: 1200 },
      { width: 800, height: 800 },
    ];
    const heights = rowShares(images).map(
      (share, index) => (share * images[index].height) / images[index].width
    );
    for (const height of heights) expect(height).toBeCloseTo(heights[0], 10);
  });

  test('keeps the shares a writer chose, whatever they add up to', () => {
    expect(rowShares([{ rowShare: 30 }, { rowShare: 30 }])).toEqual([0.5, 0.5]);
    // One picture without a share: all of them go back to the same height.
    expect(rowShares([{ rowShare: 80 }, {}])).toEqual([0.5, 0.5]);
  });

  test('leaves a tall picture beside a panorama wide enough to see', () => {
    const shares = rowShares([
      { width: 6000, height: 500 },
      { width: 500, height: 2000 },
    ]);
    expect(shares[1]).toBe(0.08);
    expect(sum(shares)).toBeCloseTo(1, 10);
  });

  test('saves percents that add up to 100', () => {
    for (const shares of [
      [1 / 3, 1 / 3, 1 / 3],
      [0.123, 0.4567, 0.4203],
    ])
      expect(sum(savedShares(shares))).toBeCloseTo(100, 5);
  });
});

describe('rows of images', () => {
  test('start again after every fourth picture, from any of them', () => {
    const last = 5;
    const walk = {
      before: (index: number) => (index > 0 ? index - 1 : null),
      after: (index: number) => (index < last ? index + 1 : null),
      isBeside: (index: number) => index > 0,
    };
    expect(rowAround(0, walk)).toEqual([0, 1, 2, 3]);
    expect(rowAround(3, walk)).toEqual([0, 1, 2, 3]);
    expect(rowAround(4, walk)).toEqual([4, 5]);
    expect(rowAround(5, walk)).toEqual([4, 5]);
  });

  test('take the place of the width and side of an image, not its values', () => {
    const image = { displayWidth: 40, align: 'end', width: 800 } as const;
    const place = rowPlace([{ rowShare: 25 }, { rowShare: 75 }], 1);
    const { attributes, style } = imageFigure(image, place);
    expect(attributes).toEqual({
      'data-image-width': undefined,
      'data-image-align': undefined,
      'data-image-row': 'next',
    });
    expect(style['--row-share']).toBe('0.75');
    expect(rowPlace([{}], 0)).toBeUndefined();
  });

  test('are read from saved documents with care', () => {
    expect(readImageLayout({ row: true, rowShare: 40 })).toEqual({
      row: true,
      rowShare: 40,
    });
    expect(readImageLayout({ row: 'yes', rowShare: 'wide' })).toEqual({});
  });
});
