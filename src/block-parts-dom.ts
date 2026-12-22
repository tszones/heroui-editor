import {
  type DOMSlot,
  type LexicalEditor,
  type LexicalNode,
  setDOMUnmanaged,
} from 'lexical';
import { blockSlots } from './block-slots.ts';
import { $renderedLook } from './block-style-dom.ts';
import type { BlockStyle } from './block-style-model.ts';

type Part = 'head' | 'foot';
const attribute = (part: Part) => `data-block-${part}`;

function findPart(host: Element, part: Part): Element | null {
  return host.querySelector(`:scope > [${attribute(part)}]`);
}

/** A closed section hides everything but its title, so parts go in there. */
function partsHost(element: HTMLElement): Element {
  return element.querySelector(':scope > summary') ?? element;
}

function createPart(host: Element, part: Part): Element {
  // A numbered list may only hold list items.
  const tag = host.tagName === 'OL' ? 'li' : 'div';
  const element = document.createElement(tag);
  // Styles tell it from the numbered items by its role.
  if (tag === 'li') element.setAttribute('role', 'listitem');
  element.contentEditable = 'false';
  element.setAttribute(attribute(part), '');
  setDOMUnmanaged(element, { captureSelection: true });
  if (part === 'head' && host.tagName !== 'SUMMARY')
    host.insertBefore(element, host.firstChild);
  else host.appendChild(element);
  return element;
}

let headCount = 0;

/** Screen readers skip what a line or a toggle holds. With parts it is neither. */
function renderHostRole(host: Element) {
  const head = findPart(host, 'head');
  if (host.tagName === 'HR') {
    if (head ?? findPart(host, 'foot')) host.setAttribute('role', 'none');
    else host.removeAttribute('role');
  } else if (host.tagName === 'SUMMARY') {
    if (head) {
      head.id ||= `heroui-block-head-${++headCount}`;
      host.setAttribute('role', 'group');
      host.setAttribute('aria-labelledby', head.id);
    } else
      for (const name of ['role', 'aria-labelledby'])
        host.removeAttribute(name);
  }
}

const hasParts = (style: BlockStyle | null) =>
  style?.block !== 'table' &&
  style?.block !== 'code' &&
  style?.block !== 'callout';

/** Makes room for what the style draws. A caption always gets a place. */
export function $renderBlockParts(
  editor: LexicalEditor,
  node: LexicalNode,
  element: HTMLElement
): void {
  const rendered = $renderedLook(editor, node);
  if (!rendered || !hasParts(rendered.style)) return;
  const { look, style } = rendered;
  const shown: Record<Part, boolean> = {
    head: !!style && 'Header' in style && !!style.Header,
    foot:
      !(style && 'View' in style) &&
      (look.caption !== '' || (!!style && 'Footer' in style)),
  };
  const host = partsHost(element);
  for (const part of ['head', 'foot'] as const) {
    const current = findPart(host, part);
    if (!shown[part]) current?.remove();
    const slot = shown[part] ? (current ?? createPart(host, part)) : null;
    blockSlots(editor, part).set(
      node.getKey(),
      slot instanceof HTMLElement ? slot : null
    );
  }
  renderHostRole(host);
}

/** Keeps the text between the parts. */
export function $slotBetweenParts<T extends HTMLElement>(
  slot: DOMSlot<T>
): DOMSlot<T> {
  const host = slot.element;
  const head = findPart(host, 'head');
  const foot = findPart(host, 'foot');
  let next = slot;
  if (head && host.tagName !== 'SUMMARY') next = next.withAfter(head);
  const end = host.tagName === 'SUMMARY' ? (head ?? foot) : foot;
  return end ? next.withBefore(end) : next;
}
