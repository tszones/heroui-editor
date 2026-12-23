import {
  type DOMConversionMap,
  type DOMExportOutput,
  type LexicalNode,
  setDOMUnmanaged,
} from 'lexical';
import { parseBlockData, safely } from './block-data.ts';
import { blockMarkup } from './block-html.tsx';
import type { ItemPlace } from './block-owner.ts';
import type { BlockDefinition } from './define-block.ts';
import { elementsToHtml } from './reader-html.ts';

/** Where Lexical keeps the text of a block. React moves it into the view. */
const bodies = new WeakMap<Element, HTMLElement>();

export const bodyOf = (host: Element) => bodies.get(host) ?? null;
export const frameOf = (host: Element) =>
  host.querySelector<HTMLElement>(':scope > [data-block-frame]');

/** Outer element of every block of this kind. */
export function createHost({ className, type }: BlockDefinition): HTMLElement {
  const element = document.createElement('div');
  element.className = className ?? 'relative my-4 first:mt-0 last:mb-0';
  element.setAttribute('data-block', type);
  return element;
}

/** A host with a frame that React draws and a body that Lexical fills. */
export function createContentHost(definition: BlockDefinition): HTMLElement {
  const host = createHost(definition);
  const frame = document.createElement('div');
  frame.setAttribute('data-block-frame', '');
  setDOMUnmanaged(frame);
  const body = document.createElement('div');
  body.setAttribute('data-block-content', '');
  host.appendChild(frame);
  host.appendChild(body);
  bodies.set(host, body);
  return host;
}

/** HTML for the clipboard and `exportHtml`. */
export function exportBlock(
  definition: BlockDefinition,
  data: object,
  place?: ItemPlace
): DOMExportOutput {
  const holdsText = (definition.content ?? 'none') !== 'none';
  const write = (from: BlockDefinition) =>
    elementsToHtml(blockMarkup(from, data, holdsText ? [] : null, place));
  // Components in `toHtml` only run here.
  const own = safely(definition, () => write(definition), null);
  const html = own ?? write({ ...definition, toHtml: undefined });
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  const [element] = parsed.body.querySelectorAll<HTMLElement>('[data-block]');
  document.adoptNode(element);
  // `toHtml` may leave its children out. The text must not get lost with them.
  const body =
    element.querySelector('[data-block-content]') ??
    element.appendChild(document.createElement('div'));
  if (holdsText) body.setAttribute('data-block-content', '');
  const title = element.querySelector('[data-block-title]');
  return {
    element,
    append: (content) => {
      // The first block of a fragment is the title.
      const first = title && content.firstChild;
      if (first) title.appendChild(first);
      body.appendChild(content);
    },
  };
}

type Create = (saved: Record<string, unknown>) => LexicalNode;

/** Leaves only the writer's text, so labels in the markup are not read as text. */
function keepContent(element: HTMLElement): void {
  const body = element.querySelector('[data-block-content]');
  const title = element.querySelector('[data-block-title]');
  // Blocks inside this one have titles of their own.
  const own = body?.contains(title) ? null : title;
  element.replaceChildren(
    ...[own, body].flatMap((part) => Array.from(part?.childNodes ?? []))
  );
}

export function importBlock(
  definition: BlockDefinition,
  create: Create
): DOMConversionMap {
  const { type, content, fromHtml } = definition;
  const own = (element: HTMLElement) => {
    const saved =
      element.dataset.block === type
        ? parseBlockData(element.dataset.blockData)
        : null;
    if (!saved) return null;
    return {
      priority: 4 as const,
      conversion: () => {
        keepContent(element);
        return { node: create(saved) };
      },
    };
  };
  const foreign = (element: HTMLElement) => {
    const data =
      fromHtml && safely(definition, () => fromHtml.read(element), null);
    if (!data) return null;
    return {
      priority: 3 as const,
      conversion: () => {
        if ((content ?? 'none') === 'none') element.replaceChildren();
        return { node: create({ ...data }) };
      },
    };
  };
  const tag = fromHtml?.tag.toLowerCase();
  if (tag === 'div') return { div: (node) => own(node) ?? foreign(node) };
  return tag ? { div: own, [tag]: foreign } : { div: own };
}
