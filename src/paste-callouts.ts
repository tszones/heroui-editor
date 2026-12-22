import { renameElement } from './paste-dom.ts';

const open = /^\s*<aside>\s*/;
const close = /\s*<\/aside>\s*$/;

/** Notion writes its callouts as the text `<aside>` around the paragraphs. */
function importNotionAside(first: Element): void {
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
  const quote = first.ownerDocument.createElement('blockquote');
  first.parentNode?.insertBefore(quote, first);
  for (const block of blocks) quote.appendChild(block);
}

/** Callouts become quotes, the closest block this editor has. */
export function importCallouts(document: Document): void {
  for (const element of document.body.querySelectorAll('.callout-block'))
    renameElement(element, 'blockquote');
  for (const element of document.body.querySelectorAll('p'))
    if (element.isConnected) importNotionAside(element);
}
