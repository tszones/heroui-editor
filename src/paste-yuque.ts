import { renameElement, unwrapElement } from './paste-dom.ts';
import { type FlatListItem, nestListItems } from './paste-lists.ts';

const listKinds = {
  'NE-OLI': 'number',
  'NE-ULI': 'bullet',
  'NE-TLI': 'check',
} as const;

function listItem(element: Element): FlatListItem {
  const content = element.querySelector('ne-oli-c, ne-uli-c, ne-tli-c');
  const checked = element.querySelector(
    'input[checked], [checked], [ne-checked="true"], [aria-checked="true"]'
  );
  // The index is drawn next to the content, so the text would repeat it.
  if (content) element.replaceChildren(...content.childNodes);
  return {
    element,
    level: Number(element.getAttribute('ne-level')) || 0,
    kind: listKinds[element.tagName as keyof typeof listKinds],
    checked: checked !== null,
  };
}

function textStyle(element: Element): void {
  const { style } = renameElement(element, 'span');
  const has = (name: string) => element.getAttribute(name) === 'true';
  if (has('ne-bold')) style.fontWeight = '700';
  if (has('ne-italic')) style.fontStyle = 'italic';
  const lines = [
    has('ne-underline') && 'underline',
    has('ne-strikethrough') && 'line-through',
  ].filter(Boolean);
  if (lines.length > 0) style.textDecoration = lines.join(' ');
}

/** Yuque copies its own elements, which HTML treats as plain inline text. */
export function importYuque(document: Document): void {
  const { body } = document;
  if (!body.querySelector('ne-text, ne-p, ne-card')) return;

  for (const element of body.querySelectorAll('ne-text')) textStyle(element);
  for (const element of body.querySelectorAll('ne-code'))
    renameElement(element, 'code');
  for (const element of body.querySelectorAll('ne-quote, ne-alert'))
    renameElement(element, 'blockquote');
  for (const element of body.querySelectorAll('ne-p'))
    renameElement(element, 'p');
  for (const element of body.querySelectorAll(
    'ne-h1, ne-h2, ne-h3, ne-h4, ne-h5, ne-h6'
  ))
    renameElement(element, element.tagName.slice(3).toLowerCase());
  nestListItems(
    Array.from(body.querySelectorAll('ne-oli, ne-uli, ne-tli'), listItem)
  );
  // Holes and cards only place the real content.
  for (const element of body.querySelectorAll('*'))
    if (element.tagName.startsWith('NE-')) unwrapElement(element);
}
