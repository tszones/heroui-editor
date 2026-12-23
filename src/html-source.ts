import { TableCellNode } from '@lexical/table';
import { createEditor, type LexicalEditor } from 'lexical';
import { type ExportOptions, exportHtml } from './document-io.ts';
import { $defaultStyle } from './html-tables.ts';

const blocks = new Set(
  'P H1 H2 H3 H4 H5 H6 UL OL LI BLOCKQUOTE PRE HR TABLE COLGROUP COL THEAD TBODY TR TH TD FIGURE FIGCAPTION IMG VIDEO DETAILS SUMMARY DIV SECTION ASIDE'.split(
    ' '
  )
);

/** Lexical writes both, `<b><strong>`. One is enough. */
const doubled: Record<string, string> = { B: 'STRONG', I: 'EM' };

/** What Lexical writes on every cell. `importHtml` ignores these values. */
function cellDefaults(): [name: string, value: string][] {
  let defaults: [string, string][] = [];
  createEditor({ nodes: [TableCellNode] }).update(
    () => {
      const style = $defaultStyle();
      defaults = Array.from(style ?? [], (name) => [
        name,
        style?.getPropertyValue(name) ?? '',
      ]);
    },
    { discrete: true }
  );
  return defaults;
}

function unwrap(element: Element) {
  element.replaceWith(...element.childNodes);
}

/** Values that only repeat what the element is or where it stands. */
function dropDefaults(
  element: HTMLElement,
  cell: ReturnType<typeof cellDefaults>
) {
  const { style, tagName } = element;
  if (tagName === 'TD' || tagName === 'TH')
    for (const [name, value] of cell)
      if (style.getPropertyValue(name) === value) style.removeProperty(name);
  if (tagName !== 'LI') return;
  element.removeAttribute('value');
  if (!element.hasAttribute('aria-checked')) return;
  element.removeAttribute('role');
  element.removeAttribute('tabindex');
  element.parentElement?.removeAttribute('__lexicallisttype');
}

/** The character next to an element in the same block, or nothing. */
function besideIt(element: Element, side: 'previousSibling' | 'nextSibling') {
  let node: Element | null = element;
  while (node && !blocks.has(node.tagName)) {
    for (let next = node[side]; next; next = next[side]) {
      if (next.nodeName === 'BR') return '';
      const text = next.textContent ?? '';
      if (text) return side === 'nextSibling' ? text[0] : (text.at(-1) ?? '');
    }
    node = node.parentElement;
  }
  return '';
}

/**
 * HTML joins repeated spaces and drops those at the edge of a line, so text
 * that has them keeps its style.
 */
function needsSpaces(element: Element): boolean {
  const text = element.textContent ?? '';
  if (/[\t\n]| {2}/.test(text)) return true;
  const isEdge = (beside: string) => beside === '' || beside === ' ';
  return (
    (text.startsWith(' ') && isEdge(besideIt(element, 'previousSibling'))) ||
    (text.endsWith(' ') && isEdge(besideIt(element, 'nextSibling')))
  );
}

function tidy(element: HTMLElement, cell: ReturnType<typeof cellDefaults>) {
  element.removeAttribute('class');
  dropDefaults(element, cell);
  if (!needsSpaces(element)) element.style.removeProperty('white-space');
  if (!element.getAttribute('style')) element.removeAttribute('style');
  const child = element.firstElementChild;
  const wrapsOne = element.childNodes.length === 1 && child;
  const empty = element.tagName === 'SPAN' && element.attributes.length === 0;
  if (empty || (wrapsOne && doubled[element.tagName] === child.tagName))
    unwrap(element);
}

function openingTag(element: Element): string {
  const html = (element.cloneNode() as Element).outerHTML;
  return html.slice(0, html.lastIndexOf('</'));
}

/** Breaks lines only between blocks, where white space has no meaning. */
function print(element: Element, indent: string): string {
  const children = [...element.children];
  const nests =
    element.tagName !== 'PRE' &&
    children.length > 0 &&
    children.length === element.childNodes.length &&
    children.every((child) => blocks.has(child.tagName));
  if (!nests) return indent + element.outerHTML;
  return [
    indent + openingTag(element),
    ...children.map((child) => print(child, `${indent}  `)),
    `${indent}</${element.tagName.toLowerCase()}>`,
  ].join('\n');
}

/**
 * HTML for people to read and edit: one block per line and no class names.
 * `importHtml` reads it back to the same document as `exportHtml`.
 */
export function exportHtmlSource(
  editor: LexicalEditor,
  options?: ExportOptions
): string {
  const { body } = new DOMParser().parseFromString(
    exportHtml(editor, options),
    'text/html'
  );
  const cell = body.querySelector('table') ? cellDefaults() : [];
  for (const element of [...body.querySelectorAll<HTMLElement>('*')].reverse())
    tidy(element, cell);
  return [...body.children].map((element) => print(element, '')).join('\n');
}
