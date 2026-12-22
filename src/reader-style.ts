import type { CSSProperties } from 'react';
import type { ReaderNode } from './reader-json.ts';
import { isSafeDeclaration } from './text-style-policy.ts';

/** CSS names whose React spelling is not the same word. */
const reactNames = [
  'WebkitBackgroundClip',
  'WebkitTextFillColor',
  'backgroundClip',
  'backgroundColor',
  'backgroundImage',
  'backgroundOrigin',
  'backgroundPosition',
  'backgroundRepeat',
  'backgroundSize',
  'borderRadius',
  'caretColor',
  'fontFamily',
  'fontFeatureSettings',
  'fontKerning',
  'fontOpticalSizing',
  'fontSize',
  'fontStretch',
  'fontStyle',
  'fontSynthesis',
  'fontVariant',
  'fontVariantCaps',
  'fontVariantLigatures',
  'fontVariantNumeric',
  'fontVariationSettings',
  'fontWeight',
  'letterSpacing',
  'lineHeight',
  'paddingBlock',
  'paddingBottom',
  'paddingInline',
  'paddingLeft',
  'paddingRight',
  'paddingTop',
  'textDecoration',
  'textDecorationColor',
  'textDecorationLine',
  'textDecorationStyle',
  'textDecorationThickness',
  'textEmphasisColor',
  'textTransform',
  'textUnderlineOffset',
  'verticalAlign',
  'whiteSpace',
  'wordSpacing',
] as const satisfies readonly (keyof CSSProperties)[];

export const kebab = (name: string) =>
  name.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase());

const reactNameOf = new Map<string, string>(
  reactNames.map((name) => [kebab(name), name])
);

/** One CSS value: no second declaration, no request to another server. */
export function safeCssValue(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const text = value.trim();
  if (!text || text.length > 500 || /[;{}<>\\@]|\/\*|url\(|image/i.test(text))
    return undefined;
  return text;
}

/** Same limits as the editor surface: see `text-style-policy.ts`. */
export function textStyle(css: unknown): CSSProperties | undefined {
  if (typeof css !== 'string' || !css) return undefined;
  const style: Record<string, string> = {};
  for (const declaration of css.split(';')) {
    const colon = declaration.indexOf(':');
    const name = declaration.slice(0, colon).trim().toLowerCase();
    const value = safeCssValue(
      declaration.slice(colon + 1).replace(/\s*!important\s*$/i, '')
    );
    if (colon > 0 && value && isSafeDeclaration(name, value))
      style[reactNameOf.get(name) ?? name] = value;
  }
  return Object.keys(style).length ? style : undefined;
}

const alignments = new Set([
  'left',
  'center',
  'right',
  'justify',
  'start',
  'end',
]);

/** Alignment and indent, written the way Lexical writes them on its elements. */
export function blockStyle(
  node: ReaderNode,
  withIndent = true
): CSSProperties | undefined {
  const style: CSSProperties = {};
  if (typeof node.format === 'string' && alignments.has(node.format))
    style.textAlign = node.format as CSSProperties['textAlign'];
  const indent = Math.min(Math.floor(Number(node.indent) || 0), 20);
  if (withIndent && indent > 0)
    style.paddingInlineStart = `calc(${indent} * var(--lexical-indent-base-value, 40px))`;
  return Object.keys(style).length ? style : undefined;
}
