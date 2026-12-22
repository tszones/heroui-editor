import type { ListNumbering } from './list-number-style.ts';
import { copyLook, moveChildren, nextSiblingElement } from './paste-dom.ts';

/** A list entry from a source that writes lists as separate blocks. */
export interface FlatListItem {
  element: Element;
  /** Distance from the outermost level. Gaps are closed when nesting. */
  level: number;
  kind: 'number' | 'bullet' | 'check';
  /** Neighbouring entries with different ids belong to separate lists. */
  list?: string;
  /** The number shown by the source. Only the first entry of a list uses it. */
  value?: number;
  /** Letters or Roman numerals. Only the first entry of a list uses it. */
  numbering?: ListNumbering;
  checked?: boolean;
}

interface OpenList extends Pick<FlatListItem, 'level' | 'kind' | 'list'> {
  element: HTMLElement;
}

function createList(item: FlatListItem): HTMLElement {
  const document = item.element.ownerDocument;
  const list = document.createElement(item.kind === 'number' ? 'ol' : 'ul');
  // The attribute Lexical's list importer reads.
  if (item.kind === 'check') list.setAttribute('__lexicallisttype', 'check');
  if (item.kind === 'number' && item.value && item.value > 1)
    list.setAttribute('start', String(item.value));
  if (item.kind === 'number' && item.numbering)
    list.setAttribute('type', item.numbering);
  return list;
}

/** Rebuilds nested `ol` and `ul` elements from blocks in document order. */
export function nestListItems(items: FlatListItem[]): void {
  const open: OpenList[] = [];
  let previous: Element | null = null;
  for (const item of items) {
    // The previous block has already moved; compare against its list instead.
    if (!previous || nextSiblingElement(previous) !== item.element)
      open.length = 0;
    while (open.length > 0) {
      const top = open[open.length - 1];
      const continues =
        top.level === item.level &&
        top.kind === item.kind &&
        (item.level > open[0].level || top.list === item.list);
      if (top.level < item.level || continues) break;
      open.pop();
    }
    let current = open.at(-1);
    if (!current || current.level < item.level) {
      const element = createList(item);
      const parent = current?.element.lastElementChild;
      if (parent) parent.appendChild(element);
      else item.element.parentNode?.insertBefore(element, item.element);
      current = { ...item, element };
      open.push(current);
    }
    const entry = item.element.ownerDocument.createElement('li');
    const align = (item.element as HTMLElement).style.textAlign;
    if (align) entry.style.textAlign = align;
    if (item.kind === 'check') {
      entry.setAttribute('role', 'checkbox');
      entry.setAttribute('aria-checked', String(item.checked === true));
    }
    moveChildren(item.element, entry);
    current.element.appendChild(entry);
    item.element.remove();
    previous = open[0].element;
  }
}

/** `[x]` from Markdown, or the boxes this editor copies and people type. */
const task = /^\s*(?:\[([ xX])\]|([☐☑☒]))\s+/;

function firstText(element: Element): Text | null {
  const walker = element.ownerDocument.createTreeWalker(
    element,
    NodeFilter.SHOW_TEXT
  );
  while (walker.nextNode())
    if (walker.currentNode.textContent?.trim())
      return walker.currentNode as Text;
  return null;
}

function markTask(item: HTMLElement): boolean {
  const text = firstText(item);
  const match = text && task.exec(text.data);
  if (!match) return false;
  text.data = text.data.slice(match[0].length);
  item.setAttribute('role', 'checkbox');
  item.setAttribute(
    'aria-checked',
    String(!' ☐'.includes(match[1] ?? match[2] ?? ''))
  );
  return true;
}

/** One list has one kind of entry here, so change lists where the kind does. */
function regroupItems(
  list: Element,
  readKind: (item: Element) => FlatListItem['kind']
): void {
  let current: HTMLElement | null = null;
  let previous: FlatListItem['kind'] | null = null;
  for (const element of Array.from(list.children)) {
    // A nested list can sit directly in a list, after the entry it belongs to.
    const kind: FlatListItem['kind'] =
      element.tagName === 'LI' ? readKind(element) : (previous ?? 'bullet');
    if (!current || kind !== previous) {
      current = createList({ element, kind, level: 0 });
      copyLook(list, current);
      previous = kind;
      list.parentNode?.insertBefore(current, list);
    }
    current.appendChild(element);
  }
  list.remove();
}

/** Notion copies to-dos as list entries that start with `[ ]` or `[x]`. */
export function importTaskLists(document: Document): void {
  for (const list of document.body.querySelectorAll('ul, ol')) {
    const tasks = new Set<Element>(
      Array.from(list.children).filter(
        (item) => item.tagName === 'LI' && markTask(item as HTMLElement)
      )
    );
    const own = list.tagName === 'OL' ? 'number' : 'bullet';
    if (tasks.size > 0)
      regroupItems(list, (item) => (tasks.has(item) ? 'check' : own));
  }
}

/** Feishu nests bullets in an `ol` and names the real kind on the entry. */
export function importTypedLists(document: Document): void {
  for (const list of document.body.querySelectorAll('ul, ol')) {
    const own = list.tagName === 'OL' ? 'number' : 'bullet';
    const readKind = (item: Element) => {
      const kind = item.getAttribute('data-list');
      return kind === 'number' || kind === 'bullet' ? kind : own;
    };
    if (Array.from(list.children).some((item) => readKind(item) !== own))
      regroupItems(list, readKind);
  }
}
