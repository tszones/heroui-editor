import type { LexicalEditor } from 'lexical';
import { hasDockedBar } from './docked-bars.ts';
import { isTouchScreen } from './platform.ts';
import { readWindowArea } from './window-area.ts';

const SPACE = 8;
/** One look after a burst of keys; the browser may scroll by itself first. */
const SETTLED = 160;

/** The caret, or the line it is on when that line is empty. */
export function findCaret(root: HTMLElement) {
  const selection = getSelection();
  if (!selection?.rangeCount || !root.contains(selection.anchorNode))
    return null;
  const range = selection.getRangeAt(0);
  const { startContainer: node } = range;
  const line = node instanceof HTMLElement ? node : node.parentElement;
  if (!line || line === root) return null;
  const caret = range.getBoundingClientRect();
  const { top, bottom } =
    caret.height > 0 ? caret : line.getBoundingClientRect();
  return { line, top, bottom };
}

type Caret = NonNullable<ReturnType<typeof findCaret>>;

/**
 * Only `scrollIntoView` also slides the view over a page that is too short to
 * scroll. Margins narrow it down to the caret: a paragraph can be taller than
 * what the keyboard leaves free.
 */
export function scrollToCaret(
  { line, top, bottom }: Caret,
  room = 0,
  behavior: ScrollBehavior = 'smooth'
) {
  const box = line.getBoundingClientRect();
  const { scrollMarginTop, scrollMarginBottom } = line.style;
  line.style.scrollMarginTop = `${box.top - top}px`;
  line.style.scrollMarginBottom = `${bottom - box.bottom + room}px`;
  line.scrollIntoView({ block: 'nearest', behavior });
  line.style.scrollMarginTop = scrollMarginTop;
  line.style.scrollMarginBottom = scrollMarginBottom;
}

/**
 * Enter on a phone can move the caret behind the keyboard: the browser follows
 * typed letters only, and Lexical measures the window as if there was no
 * keyboard. A toolbar resting on the keyboard looks after the caret itself.
 */
export function registerCaretInView(editor: LexicalEditor): () => void {
  return editor.registerRootListener((root) => {
    if (!root) return;
    const { ownerDocument: page } = root;
    let timer = 0;
    const show = () => {
      if (page.activeElement !== root || hasDockedBar()) return;
      const caret = findCaret(root);
      if (caret && caret.bottom > readWindowArea(root).bottom)
        scrollToCaret(caret, SPACE);
    };
    const follow = () => {
      clearTimeout(timer);
      if (page.activeElement !== root || !isTouchScreen()) return;
      if (getSelection()?.isCollapsed) timer = window.setTimeout(show, SETTLED);
    };
    // From here on the reader decides what is on the screen.
    const stop = () => clearTimeout(timer);
    page.addEventListener('selectionchange', follow);
    page.addEventListener('touchmove', stop, { passive: true });
    return () => {
      stop();
      page.removeEventListener('selectionchange', follow);
      page.removeEventListener('touchmove', stop);
    };
  });
}
