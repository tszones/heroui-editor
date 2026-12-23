import { DOMRenderExtension, domOverride } from '@lexical/html';
import { LinkNode } from '@lexical/link';
import {
  configExtension,
  defineExtension,
  getStyleObjectFromCSS,
  setDOMStyleObject,
  TextNode,
} from 'lexical';
import { linkExtension } from './plain-link.ts';
import { isSafeDeclaration } from './text-style-policy.ts';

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
    linkExtension,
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
