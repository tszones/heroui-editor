/**
 * Text styles are free-form CSS in the saved document, and a saved document can
 * come from anyone. A style may change how the text looks, but not where the
 * page puts it, how far it reaches past its line, or what the page downloads.
 */

export const kebab = (name: string) =>
  name.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase());

/** Every property a saved text style may set: its CSS name and React's. */
export const textStyleNames = new Map<string, string>();
function cssName(name: string) {
  textStyleNames.set(kebab(name), name);
  return kebab(name);
}

/** Paints the text or the box right behind it, so any size is harmless. */
const paintProperties = new Set(
  [
    'color',
    'background',
    'backgroundClip',
    'backgroundColor',
    'backgroundImage',
    'backgroundOrigin',
    'backgroundPosition',
    'backgroundRepeat',
    'backgroundSize',
    'borderRadius',
    'caretColor',
    'textDecorationColor',
    'textEmphasisColor',
    'WebkitBackgroundClip',
    'WebkitTextFillColor',
  ].map(cssName)
);

const paintFunction =
  /^(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark|var|calc|(repeating-)?(linear|radial|conic)-gradient)$/;

/** Picks a face or a line style. None of these take a length. */
const typeProperties = new Set(
  [
    'fontFamily',
    'fontFeatureSettings',
    'fontKerning',
    'fontOpticalSizing',
    'fontStretch',
    'fontStyle',
    'fontSynthesis',
    'fontVariant',
    'fontVariantCaps',
    'fontVariantLigatures',
    'fontVariantNumeric',
    'fontVariationSettings',
    'fontWeight',
    'opacity',
    'textDecorationLine',
    'textDecorationStyle',
    'textTransform',
  ].map(cssName)
);

type SizeRule = { functions?: RegExp; max: number; min: number };

const padding: SizeRule = { max: 16, min: 0 };
const responsiveSize = /^(clamp|max|min|var)$/;

/**
 * Lengths a line of text can hold, in pixels at the default 16px font size.
 * Past these limits text starts to cover what is around the editor.
 */
const sizeRules = new Map(
  Object.entries<SizeRule>({
    fontSize: { functions: responsiveSize, max: 128, min: 0 },
    letterSpacing: { max: 32, min: -2 },
    lineHeight: { max: 96, min: 12 },
    padding,
    paddingBlock: padding,
    paddingBottom: padding,
    paddingInline: padding,
    paddingLeft: padding,
    paddingRight: padding,
    paddingTop: padding,
    textDecoration: { max: 16, min: 0 },
    textDecorationThickness: { max: 16, min: 0 },
    textUnderlineOffset: { max: 16, min: -16 },
    verticalAlign: { max: 16, min: -16 },
    wordSpacing: { max: 64, min: -2 },
  }).map(([name, rule]) => [cssName(name), rule])
);

const unitPixels = new Map([
  ['%', 0.16],
  ['em', 16],
  ['pt', 4 / 3],
  ['px', 1],
  ['rem', 16],
  ['vh', 10],
  ['vw', 16],
]);

/** `nowrap` and `pre` would let one long line run out of the editor. */
const whiteSpace = cssName('whiteSpace');
const wrappingWhiteSpace = new Set([
  'break-spaces',
  'normal',
  'pre-line',
  'pre-wrap',
]);

function usesOnly(value: string, allowed: RegExp): boolean {
  for (const [, name] of value.matchAll(/([^\s(),]*)\(/g)) {
    if (!allowed.test(name)) return false;
  }
  return true;
}

function isSizeWithin(
  property: string,
  value: string,
  { functions = /^$/, max, min }: SizeRule
): boolean {
  if (!usesOnly(value, functions)) return false;
  for (const token of value.split(/[\s(),]+/)) {
    if (token === '' || /^(--[\w-]+|-?[a-z][a-z-]*|#[\da-f]+)$/.test(token))
      continue;
    const number = /^([-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)([a-z%]*)$/.exec(
      token
    );
    if (!number) return false;
    const amount = Number(number[1]);
    // A bare number is a multiple of the font size for line-height only.
    const unit = number[2] || (property === 'line-height' ? 'em' : 'px');
    const scale = unitPixels.get(unit);
    if (scale === undefined) return false;
    if (amount * scale < min || amount * scale > max) return false;
  }
  return true;
}

export function isSafeDeclaration(name: string, rawValue: string): boolean {
  const property = name.toLowerCase();
  const value = rawValue.toLowerCase().replace(/\s*!important\s*$/, '');
  // Escapes can spell a function name in a way the checks below cannot see.
  if (value.includes('\\')) return false;
  if (paintProperties.has(property)) return usesOnly(value, paintFunction);
  if (typeProperties.has(property)) return usesOnly(value, /^var$/);
  if (property === whiteSpace) return wrappingWhiteSpace.has(value.trim());
  const rule = sizeRules.get(property);
  return rule !== undefined && isSizeWithin(property, value, rule);
}
