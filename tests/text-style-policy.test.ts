import { describe, expect, test } from 'bun:test';
import { safeLinkRel, splitTextStyle } from '../src/safe-rendering.ts';
import {
  fontFamilies,
  fontSizes,
  highlightColors,
  textColors,
} from '../src/text-style.ts';

const kept = (css: string) => Object.keys(splitTextStyle(css).safe);
const dropped = (css: string) => splitTextStyle(css).unsafe;

describe('text style policy', () => {
  test('every built-in toolbar choice is kept', () => {
    const styles = [
      ...fontFamilies.map(({ id }) => `font-family: ${id}`),
      ...fontSizes.map(({ id }) => `font-size: ${id}`),
      ...textColors.map(({ id }) => `color: ${id}`),
      ...highlightColors.map(({ id }) => `background-color: ${id}`),
    ];
    for (const css of styles) expect(dropped(css)).toEqual([]);
  });

  test.each([
    'color: rgb(10 20 30 / 50%)',
    'color: color-mix(in oklab, var(--accent) 40%, transparent)',
    'background: linear-gradient(90deg, #f00, var(--accent))',
    '-webkit-background-clip: text',
    'font-family: "Open Sans", Arial, sans-serif',
    'font-weight: 650',
    'font-size: 11pt',
    'font-size: 150%',
    'font-size: clamp(1rem, 4vw, 3rem)',
    'font-size: var(--text-lg)',
    'line-height: 1.38',
    'line-height: 24px',
    'letter-spacing: -0.02em',
    'vertical-align: baseline',
    'vertical-align: 2px',
    'white-space: pre-wrap',
    'text-decoration: underline 2px #ff0000',
    'padding: 2px 0.25em',
    'border-radius: 9999px',
    'color: red !important',
  ])('keeps %s', (css) => {
    expect(dropped(css)).toEqual([]);
    expect(kept(css)).toHaveLength(1);
  });

  test.each([
    'position: absolute',
    'display: block',
    'width: 100vw',
    'margin: 0 0 0 -40px',
    'transform: scale(4)',
    'box-shadow: 0 0 0 99px red',
    'text-shadow: 90px 90px red',
    '--accent: red',
    'background-image: url(https://files.example/a.png)',
    'background: image-set("https://files.example/a.png" 1x)',
    'background: var(--missing, url(https://files.example/a.png))',
    String.raw`background: u\72l(https://files.example/a.png)`,
    'padding: 40px',
    'padding: 3e3px',
    'padding: calc(1px * 900)',
    'padding: var(--container-7xl)',
    'font-size: 900px',
    'font-size: max(1rem, 900px)',
    'font-size: 90cm',
    'line-height: 0',
    'letter-spacing: -40px',
    'text-decoration: underline 900px red',
    'white-space: nowrap',
  ])('drops %s', (css) => {
    expect(kept(css)).toEqual([]);
    expect(dropped(css)).toHaveLength(1);
  });
});

test.each([
  ['', 'opener', 'opener'],
  ['_self', '', ''],
  ['_blank', '', ''],
  ['_blank', 'noreferrer', 'noreferrer'],
  ['_blank', 'opener', 'noopener'],
  ['_BLANK', 'Opener nofollow', 'nofollow noopener'],
  ['_blank', 'opener noreferrer', 'noreferrer'],
  ['docs', '', 'noopener'],
])('link target %p with rel %p becomes %p', (target, rel, expected) => {
  expect(safeLinkRel(target, rel)).toBe(expected);
});
