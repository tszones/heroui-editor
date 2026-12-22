import type { LexicalEditor } from 'lexical';
import { readOutline } from './outline.ts';
import { readVisibleArea } from './selection-toolbar-measure.ts';

/** Space kept above a heading after jumping to it. */
const GAP = 16;
/** A heading counts as reached a little before it touches the top. */
const REACH = 48;

function scrollsVertically(element: Element) {
  if (element.scrollHeight <= element.clientHeight + 1) return false;
  return /auto|scroll|overlay/.test(getComputedStyle(element).overflowY);
}

/** The element that moves the document: the editor's own or one of the host. */
export function scrollerOf(root: HTMLElement): Element {
  let element = root.parentElement;
  while (element && element !== document.body) {
    if (scrollsVertically(element)) return element;
    element = element.parentElement;
  }
  return document.scrollingElement ?? document.documentElement;
}

/** Upper edge of the text one can read, below every bar on top of it. */
function readableTop(root: HTMLElement, scroller: Element) {
  const { top } = readVisibleArea(root, null);
  return scroller === document.scrollingElement
    ? top
    : Math.max(top, scroller.getBoundingClientRect().top);
}

/** Scrolls so the heading is the first line, clear of toolbars and headers. */
export function scrollToHeading(editor: LexicalEditor, key: string) {
  const root = editor.getRootElement();
  const heading = editor.getElementByKey(key);
  if (!root || !heading) return;
  const scroller = scrollerOf(root);
  const move = () =>
    scroller.scrollBy({
      top:
        heading.getBoundingClientRect().top - readableTop(root, scroller) - GAP,
      behavior: 'instant',
    });
  move();
  // A sticky header only shows its height once the page has scrolled, and
  // the rest of the page cannot be measured while a menu is closing.
  const settle = () => {
    if (root.closest('[inert]')) requestAnimationFrame(settle);
    else move();
  };
  settle();
}

/** Heading of the text at the top of the screen. */
export function readActiveHeading(editor: LexicalEditor): string | null {
  const root = editor.getRootElement();
  if (!root) return null;
  const headings = readOutline(editor).flatMap(({ key }) => {
    const element = editor.getElementByKey(key);
    return element ? [{ key, top: element.getBoundingClientRect().top }] : [];
  });
  if (headings.length === 0) return null;
  const line = readableTop(root, scrollerOf(root)) + GAP + REACH;
  return (headings.findLast(({ top }) => top <= line) ?? headings[0]).key;
}
