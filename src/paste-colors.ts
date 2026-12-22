import { moveChildren } from './paste-dom.ts';
import { highlightColors, textColors } from './text-style.ts';

type ColorName = 'warning' | 'success' | 'accent' | 'danger';

/** Word writes its highlighter pens by name. */
const named: Record<string, [number, number, number]> = {
  yellow: [255, 255, 0],
  lime: [0, 255, 0],
  green: [0, 128, 0],
  aqua: [0, 255, 255],
  cyan: [0, 255, 255],
  teal: [0, 128, 128],
  blue: [0, 0, 255],
  navy: [0, 0, 128],
  fuchsia: [255, 0, 255],
  magenta: [255, 0, 255],
  purple: [128, 0, 128],
  red: [255, 0, 0],
  maroon: [128, 0, 0],
  olive: [128, 128, 0],
  orange: [255, 165, 0],
};

function readColor(value: string): [number, number, number] | null {
  const name = named[value.trim().toLowerCase()];
  if (name) return name;
  if (!/^rgba?\(/.test(value)) return null;
  const [red, green, blue, alpha = 1] = (value.match(/[\d.]+/g) ?? []).map(
    Number
  );
  return alpha > 0.1 && blue !== undefined ? [red, green, blue] : null;
}

/** The theme color closest to a literal one, or null for black, gray and white. */
export function nearestColor(value: string): ColorName | null {
  const color = readColor(value);
  if (!color) return null;
  const [red, green, blue] = color;
  const high = Math.max(...color);
  const range = high - Math.min(...color);
  if (range < 24 || range / high < 0.12) return null;
  let hue = 0;
  if (high === red) hue = ((green - blue) / range + 6) % 6;
  else if (high === green) hue = (blue - red) / range + 2;
  else hue = (red - green) / range + 4;
  hue *= 60;
  if (hue < 20 || hue >= 330) return 'danger';
  if (hue < 70) return 'warning';
  return hue < 170 ? 'success' : 'accent';
}

const inlineTags =
  'span, font, b, strong, i, em, u, s, del, strike, mark, ne-text';
const drawnByEditor = 'a, pre, code, h1, h2, h3, h4, h5, h6';

const textLength = (element: Element) =>
  (element.textContent ?? '').replace(/\s/g, '').length;

type ColorProperty = 'color' | 'backgroundColor';

/**
 * Finds the parts an author colored. A color on most of the text is the look
 * of the page instead.
 */
function findColored(document: Document, property: ColorProperty) {
  const total = textLength(document.body);
  const found = new Map<ColorName, HTMLElement[]>();
  for (const element of document.body.querySelectorAll<HTMLElement>(
    inlineTags
  )) {
    const name = nearestColor(element.style[property]);
    const plain =
      !element.closest(drawnByEditor) && !element.querySelector('code');
    if (name && plain) found.set(name, [...(found.get(name) ?? []), element]);
  }
  for (const [name, elements] of found) {
    const size = elements.reduce((sum, item) => sum + textLength(item), 0);
    if (size * 2 > total && document.body.childElementCount > 1)
      found.delete(name);
  }
  return found;
}

/** Palette values are theme variables that carry the name. */
const token = (colors: readonly { id: string }[], name: ColorName) =>
  colors.find(({ id }) => id.includes(`--${name}`))?.id ?? '';

/** Replaces literal colors with the theme colors the editor's menus offer. */
export function importColors(document: Document): void {
  for (const [name, elements] of findColored(document, 'color'))
    for (const element of elements)
      element.style.color = token(textColors, name);
  for (const [name, elements] of findColored(document, 'backgroundColor'))
    for (const element of elements) {
      if (name !== 'warning') {
        element.style.backgroundColor = token(highlightColors, name);
        continue;
      }
      // The ordinary marker, which Markdown can also write as `==text==`.
      const mark = document.createElement('mark');
      moveChildren(element, mark);
      element.appendChild(mark);
    }
}
