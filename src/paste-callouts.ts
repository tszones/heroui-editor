import { $getEditor } from 'lexical';
import { supportsBlock } from './block-support.ts';
import type { CalloutTone } from './callout-tones.ts';
import { renameElement } from './paste-dom.ts';

const open = /^\s*<aside>\s*/;
const close = /\s*<\/aside>\s*$/;

/** Feishu says what a callout is for only by its background color. */
function toneOf(element: Element): CalloutTone {
  const color =
    element instanceof HTMLElement ? element.style.backgroundColor : '';
  const [red, green, blue] = (color.match(/[\d.]+/g) ?? []).map(Number);
  const most = Math.max(red, green, blue);
  if (!(most - Math.min(red, green, blue) > 4)) return 'neutral';
  if (most === blue) return 'info';
  if (most === green) return 'success';
  // Red with nearly as much green is orange or yellow.
  return green - blue > (red - blue) / 4 ? 'warning' : 'danger';
}

/** Notion writes its callouts as the text `<aside>` around the paragraphs. */
function importNotionAside(first: Element, tag: string): void {
  const start = first.firstChild;
  if (start?.nodeType !== Node.TEXT_NODE || !open.test(start.textContent ?? ''))
    return;
  const blocks: Element[] = [];
  let last: Element | null = first;
  while (last && !close.test(last.textContent ?? '')) {
    blocks.push(last);
    last = last.nextElementSibling;
  }
  const end = last?.lastChild;
  if (!last || end?.nodeType !== Node.TEXT_NODE) return;
  blocks.push(last);

  start.textContent = (start.textContent ?? '').replace(open, '');
  if (!start.textContent && start.nextSibling?.nodeName === 'BR')
    start.nextSibling.remove();
  end.textContent = (end.textContent ?? '').replace(close, '');
  const callout = first.ownerDocument.createElement(tag);
  callout.dataset.callout = 'neutral';
  first.parentNode?.insertBefore(callout, first);
  for (const block of blocks) callout.appendChild(block);
  // Notion closes the callout in a paragraph of its own.
  if (blocks.length > 1 && !last.textContent?.trim() && !last.children.length)
    last.remove();
}

/** Editors without callouts get a quote, the closest block they have. */
export function $importCallouts(document: Document): void {
  const tag = supportsBlock($getEditor(), 'callout') ? 'aside' : 'blockquote';
  for (const element of document.body.querySelectorAll('.callout-block'))
    renameElement(element, tag).dataset.callout = toneOf(element);
  for (const element of document.body.querySelectorAll('p'))
    if (element.isConnected) importNotionAside(element, tag);
}
