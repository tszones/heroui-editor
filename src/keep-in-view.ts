import type { LexicalEditor } from 'lexical';
import { isTouchScreen } from './platform.ts';
import { readVisibleWindow } from './visible-window.ts';

const SPACE = 8;
/** The browser slides the page for a while after the keyboard moved in. */
const SETTLED = 160;

const frameOf = (editor: LexicalEditor) =>
  editor.getRootElement()?.closest<HTMLElement>('[data-editor-frame]');

/** Calls back whenever the box around the editor gets another size. */
function onResize(editor: LexicalEditor, callback: () => void) {
  const observer = new ResizeObserver(callback);
  const unregister = editor.registerRootListener(() => {
    observer.disconnect();
    const frame = frameOf(editor);
    if (frame) observer.observe(frame);
  });
  return () => {
    observer.disconnect();
    unregister();
  };
}

/** Everything around the box that can scroll, the page last. */
function scrollersOf(frame: HTMLElement) {
  const found: Element[] = [];
  for (let el = frame.parentElement; el; el = el.parentElement)
    if (/auto|scroll/.test(getComputedStyle(el).overflowY)) found.push(el);
  return [...found, document.scrollingElement ?? document.documentElement];
}

/** A box that grows at the end of a page would push its buttons out of sight. */
function followGrowth(editor: LexicalEditor) {
  return onResize(editor, () => {
    const frame = frameOf(editor);
    if (!frame?.contains(document.activeElement)) return;
    if (frame.offsetHeight < window.innerHeight - 80)
      frame.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  });
}

/**
 * Most phones lay the keyboard over the page. With
 * `interactive-widget=resizes-content` the page gets shorter instead, so what
 * counts is the room there was before, upright or on its side.
 */
function keyboardWatch(viewport: VisualViewport): () => boolean {
  let width = 0;
  let room = 0;
  return () => {
    if (window.innerWidth !== width) room = 0;
    width = window.innerWidth;
    room = Math.max(room, window.innerHeight);
    return room - viewport.height * viewport.scale > 120;
  };
}

/**
 * A phone's keyboard covers whatever is below the caret, such as Send. The box
 * stays above it: the page scrolls, and where it cannot, as in a chat that
 * fills the screen, the box is lifted.
 */
function followKeyboard(editor: LexicalEditor, viewport: VisualViewport) {
  const events = new AbortController();
  const isOpen = keyboardWatch(viewport);
  let timer = 0;
  let lifted: HTMLElement | null = null;

  const drop = () => {
    if (lifted) lifted.style.translate = '';
    lifted = null;
  };
  const place = () => {
    const frame = frameOf(editor);
    if (!isOpen() || !frame?.contains(document.activeElement)) return drop();
    // Too tall to fit: the browser keeps the line with the caret in sight.
    if (frame.offsetHeight + SPACE > viewport.height) return drop();
    const shown = readVisibleWindow().bottom;
    const below = (edge: number) => {
      const { bottom } = frame.getBoundingClientRect();
      const lift = Number.parseFloat(frame.style.translate.split(' ')[1]) || 0;
      return bottom - lift + SPACE - edge;
    };
    for (const panel of scrollersOf(frame)) {
      // A panel cuts the box off at its own edge, above the keyboard or not.
      const edge =
        panel === document.scrollingElement
          ? shown
          : Math.min(shown, panel.getBoundingClientRect().bottom);
      if (below(edge) > 0) panel.scrollTop += below(edge);
    }
    const rest = below(shown);
    if (rest <= 1) return drop();
    lifted = frame;
    frame.style.translate = `0 ${-rest}px`;
  };
  const schedule = () => {
    // Focus comes before the keyboard, so this sees the page at full height.
    isOpen();
    clearTimeout(timer);
    timer = window.setTimeout(place, SETTLED);
  };

  const options = { signal: events.signal, passive: true };
  viewport.addEventListener('resize', schedule, options);
  viewport.addEventListener('scroll', schedule, options);
  window.addEventListener('focusin', schedule, options);
  window.addEventListener('focusout', schedule, options);
  // Every new line pushes the buttons further down.
  const unregister = onResize(editor, schedule);
  return () => {
    events.abort();
    clearTimeout(timer);
    unregister();
    drop();
  };
}

/** While somebody writes, the whole box stays on the screen, buttons included. */
export function registerKeepInView(editor: LexicalEditor): () => void {
  const viewport = window.visualViewport;
  return viewport && isTouchScreen()
    ? followKeyboard(editor, viewport)
    : followGrowth(editor);
}
