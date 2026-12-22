import { DOMRenderExtension, domOverride } from '@lexical/html';
import { LinkExtension, LinkNode } from '@lexical/link';
import {
  configExtension,
  defineExtension,
  getStyleObjectFromCSS,
  setDOMStyleObject,
  TextNode,
} from 'lexical';

/**
 * Text styles are free-form CSS in the saved document, and a saved document can
 * come from anyone. A style may change how the text looks, but not where the
 * page puts it, how far it reaches past its line, or what the page downloads.
 */

/** Paints the text or the box right behind it, so any size is harmless. */
const paintProperties = new Set([
  'color',
  'background',
  'background-clip',
  'background-color',
  'background-image',
  'background-origin',
  'background-position',
  'background-repeat',
  'background-size',
  'border-radius',
  'caret-color',
  'text-decoration-color',
  'text-emphasis-color',
  '-webkit-background-clip',
  '-webkit-text-fill-color',
]);

const paintFunction =
  /^(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark|var|calc|(repeating-)?(linear|radial|conic)-gradient)$/;

/** Picks a face or a line style. None of these take a length. */
const typeProperties = new Set([
  'font-family',
  'font-feature-settings',
  'font-kerning',
  'font-optical-sizing',
  'font-stretch',
  'font-style',
  'font-synthesis',
  'font-variant',
  'font-variant-caps',
  'font-variant-ligatures',
  'font-variant-numeric',
  'font-variation-settings',
  'font-weight',
  'opacity',
  'text-decoration-line',
  'text-decoration-style',
  'text-transform',
]);

type SizeRule = { functions?: RegExp; max: number; min: number };

const padding: SizeRule = { max: 16, min: 0 };
const responsiveSize = /^(clamp|max|min|var)$/;

/**
 * Lengths a line of text can hold, in pixels at the default 16px font size.
 * Past these limits text starts to cover what is around the editor.
 */
const sizeRules = new Map<string, SizeRule>([
  ['font-size', { functions: responsiveSize, max: 128, min: 0 }],
  ['letter-spacing', { max: 32, min: -2 }],
  ['line-height', { max: 96, min: 12 }],
  ['padding', padding],
  ['padding-block', padding],
  ['padding-bottom', padding],
  ['padding-inline', padding],
  ['padding-left', padding],
  ['padding-right', padding],
  ['padding-top', padding],
  ['text-decoration', { max: 16, min: 0 }],
  ['text-decoration-thickness', { max: 16, min: 0 }],
  ['text-underline-offset', { max: 16, min: -16 }],
  ['vertical-align', { max: 16, min: -16 }],
  ['word-spacing', { max: 64, min: -2 }],
]);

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

function isSafeDeclaration(name: string, rawValue: string): boolean {
  const property = name.toLowerCase();
  const value = rawValue.toLowerCase().replace(/\s*!important\s*$/, '');
  // Escapes can spell a function name in a way the checks below cannot see.
  if (value.includes('\\')) return false;
  if (paintProperties.has(property)) return usesOnly(value, paintFunction);
  if (typeProperties.has(property)) return usesOnly(value, /^var$/);
  if (property === 'white-space') return wrappingWhiteSpace.has(value.trim());
  const rule = sizeRules.get(property);
  return rule !== undefined && isSizeWithin(property, value, rule);
}

/** Splits an inline style into what may be rendered and what may not. */
export function splitTextStyle(css: string): {
  safe: Record<string, string>;
  unsafe: string[];
} {
  const safe: Record<string, string> = {};
  const unsafe: string[] = [];
  for (const [name, value] of Object.entries(getStyleObjectFromCSS(css))) {
    if (isSafeDeclaration(name, value)) safe[name] = value;
    else unsafe.push(name);
  }
  return { safe, unsafe };
}

/**
 * Takes back only what the saved style added, so a host node that sets its own
 * styles in createDOM keeps them.
 */
function dropUnsafeStyle(node: TextNode, element: HTMLElement): void {
  const css = node.getStyle();
  if (css === '') return;
  const { safe, unsafe } = splitTextStyle(css);
  if (unsafe.length === 0) return;
  for (const name of unsafe) element.style.removeProperty(name);
  // Removing a shorthand also clears the longhands that came with it.
  setDOMStyleObject(element.style, safe);
  if (element.getAttribute('style') === '') element.removeAttribute('style');
}

const sameWindow = new Set(['', '_parent', '_self', '_top']);

/** The page a link opens must not be able to navigate the page it came from. */
export function safeLinkRel(target: string, rel: string): string {
  const name = target.toLowerCase();
  if (sameWindow.has(name)) return rel;
  const tokens = rel.split(/\s+/).filter(Boolean);
  const kept = tokens.filter((token) => token.toLowerCase() !== 'opener');
  // Browsers already treat `_blank` as noopener unless the link opts out.
  if (kept.length === tokens.length && name === '_blank') return rel;
  if (kept.some((token) => /^(noopener|noreferrer)$/i.test(token)))
    return kept.join(' ');
  return [...kept, 'noopener'].join(' ');
}

function protectOpener(element: HTMLElement): void {
  const rel = element.getAttribute('rel') ?? '';
  const next = safeLinkRel(element.getAttribute('target') ?? '', rel);
  if (next !== rel) element.setAttribute('rel', next);
}

/**
 * Links, plus a filter at the point where nodes become DOM. The editor surface
 * and HTML export both pass through here, whichever way the content came in,
 * and the document itself is never rewritten.
 */
export const safeRenderingExtension = defineExtension({
  name: '@heroui-editor/safe-rendering',
  dependencies: [
    LinkExtension,
    configExtension(DOMRenderExtension, {
      overrides: [
        domOverride([TextNode], {
          $createDOM(node, $next) {
            const element = $next();
            dropUnsafeStyle(node, element);
            return element;
          },
          $updateDOM(node, _previous, element, $next) {
            const replace = $next();
            if (!replace) dropUnsafeStyle(node, element);
            return replace;
          },
        }),
        domOverride([LinkNode], {
          $createDOM(_node, $next) {
            const element = $next();
            protectOpener(element);
            return element;
          },
          $updateDOM(_node, _previous, element, $next) {
            const replace = $next();
            if (!replace) protectOpener(element);
            return replace;
          },
        }),
      ],
    }),
  ],
});
