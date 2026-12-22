import type { MigrationContext } from './types.ts';

const plainColor =
  /^(?:#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|(?:rgb|hsl)a?\([\d\s.,%/a-z]+\)|[a-z]+)$/i;
const noColor = /^(?:transparent|inherit|initial|unset|none|currentcolor)$/i;

export function safeColor(value: unknown): string | null {
  const color = typeof value === 'string' ? value.trim() : '';
  return plainColor.test(color) ? color : null;
}

/** Red, green and blue from 0 to 255. Null for names and translucent colors. */
function channels(color: string): number[] | null {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color)?.[1];
  if (hex) {
    const size = hex.length / 3;
    return [0, 1, 2].map((i) =>
      Number.parseInt(hex.slice(i * size, (i + 1) * size).padEnd(2, hex[i]), 16)
    );
  }
  const rgb =
    /^rgba?\((\d+)[\s,]+(\d+)[\s,]+(\d+)(?:[\s,/]+(?:1|100%))?\)$/i.exec(color);
  return rgb ? rgb.slice(1, 4).map(Number) : null;
}

function isBlack(color: string) {
  return (
    /^(?:black|windowtext)$/i.test(color) ||
    channels(color)?.every((value) => value === 0) === true
  );
}

function isWhite(color: string) {
  return (
    /^(?:white|window)$/i.test(color) ||
    channels(color)?.every((value) => value === 255) === true
  );
}

/** A background worth keeping: a real color that is not the page's own. */
export function shading(value: unknown): string | null {
  const color = safeColor(value);
  return color && !noColor.test(color) && !isWhite(color) ? color : null;
}

/** Marked text keeps its own background, so it cannot follow a dark theme. */
export function readableOn(background: string): string {
  const rgb = channels(background);
  // A color name was marked on a light page, where the text was black.
  if (!rgb) return /^[a-z]+$/i.test(background) ? 'black' : '';
  const [r, g, b] = rgb.map((value) => {
    const part = value / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? 'black' : 'white';
}

export interface TextLook {
  color?: unknown;
  background?: unknown;
  fontFamily?: unknown;
  fontSize?: unknown;
}

/**
 * Checked inline CSS. Every value comes from an old document, so only values
 * that match a known shape reach the style attribute.
 */
export function textStyle(
  look: TextLook,
  at: string,
  { report }: MigrationContext
): string {
  const css: string[] = [];
  let background = '';
  if (look.background) {
    const value = safeColor(look.background);
    if (!value) report.add('color removed', look.background, at);
    else if (isWhite(value)) report.add('color changed', value, at);
    else background = shading(value) ?? '';
  }
  if (look.color) {
    const value = safeColor(look.color);
    if (!value) report.add('color removed', look.color, at);
    else if (isBlack(value) && !background)
      report.add('color changed', value, at);
    else if (!noColor.test(value)) css.push('color: ' + value);
  }
  if (background) {
    const readable = look.color ? '' : readableOn(background);
    if (readable) css.push('color: ' + readable);
    css.push('background-color: ' + background);
  }
  if (look.fontSize) {
    const size = String(look.fontSize).trim();
    if (/^(?:\d+|\d*\.\d+)(?:px|pt|em|rem|%)?$/.test(size))
      css.push('font-size: ' + size + (/\d$/.test(size) ? 'px' : ''));
    else report.add('font-size removed', look.fontSize, at);
  }
  if (look.fontFamily) {
    const family = String(look.fontFamily).trim();
    if (/^var\(--font-[a-z]+, [a-z-]+\)$/.test(family))
      css.push('font-family: ' + family);
    else if (/^[\p{L}\p{N}\s,'"_-]{1,200}$/u.test(family))
      css.push(
        'font-family: ' +
          (family.includes(',')
            ? family
            : family + ', var(--font-sans, sans-serif)')
      );
    else report.add('font removed', look.fontFamily, at);
  }
  return css.length ? css.join('; ') + ';' : '';
}
