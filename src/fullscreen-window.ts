import {
  COMMAND_PRIORITY_LOW,
  KEY_ESCAPE_COMMAND,
  type LexicalEditor,
} from 'lexical';
import { overrideStyles, quietPage } from './fullscreen-page.ts';
import { isComposingKey } from './ime.ts';

interface Options {
  frame: HTMLElement;
  /** Holds the editor's own open menus. */
  layer: HTMLElement;
  editor: LexicalEditor;
  leave: () => void;
}

const styles: Record<string, string> = {
  position: 'fixed',
  inset: '0 auto auto 0',
  'z-index': '50',
  width: '100%',
  height: '100dvh',
  'max-width': 'none',
  'min-width': '0',
  'max-height': 'none',
  'min-height': '0',
  margin: '0',
  padding:
    'env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)',
  border: '0',
  'border-radius': '0',
  'box-shadow': 'none',
  color: 'inherit',
  background: 'var(--background)',
};

function applyStyles(frame: HTMLElement) {
  const column = getComputedStyle(frame).getPropertyValue('--editor-column');
  // Lines across a whole screen are hard to read.
  const values = column ? styles : { ...styles, '--editor-column': '48rem' };
  return overrideStyles([[frame, values]]);
}

/** The part of the window above a phone keyboard. */
function followVisibleHeight(frame: HTMLElement) {
  const view = window.visualViewport;
  const fit = () => {
    const height = view ? `${view.height}px` : '100dvh';
    frame.style.setProperty('top', `${view?.offsetTop ?? 0}px`, 'important');
    frame.style.setProperty('height', height, 'important');
  };
  fit();
  view?.addEventListener('resize', fit);
  view?.addEventListener('scroll', fit);
  return () => {
    view?.removeEventListener('resize', fit);
    view?.removeEventListener('scroll', fit);
  };
}

function rememberScroll(from: HTMLElement) {
  const saved: [Element, number, number][] = [];
  for (let at: Element | null = from; at; at = at.parentElement)
    saved.push([at, at.scrollLeft, at.scrollTop]);
  return () => {
    for (const [element, left, top] of saved)
      element.scrollTo({ left, top, behavior: 'instant' });
  };
}

/** The line being written, or the first block in view. */
function readingPoint(editor: LexicalEditor): Element | undefined {
  const root = editor.getRootElement();
  const inView = (element: Element) => {
    const { top, bottom } = element.getBoundingClientRect();
    return bottom > 0 && top < window.innerHeight;
  };
  const anchor = document.getSelection()?.anchorNode;
  const line = anchor instanceof Element ? anchor : anchor?.parentElement;
  if (root && line && line !== root && root.contains(line) && inView(line))
    return line;
  return [...(root?.children ?? [])].find(inView);
}

const overlays =
  '[role=menu],[role=listbox],[role=dialog],[role=alertdialog],[role=toolbar]';

/**
 * Menus stay mounted while they are closed, so look at what can be seen. The
 * editor's own are in the layer, those of HeroUI and the app are on the page.
 */
function shows({ frame, layer }: Options, selector: string) {
  return [...document.querySelectorAll(selector)].some(
    (element) =>
      (layer.contains(element) || !frame.contains(element)) &&
      // The dialog that the editor is in.
      !element.contains(frame) &&
      !element.closest('[inert]') &&
      getComputedStyle(element).visibility !== 'hidden'
  );
}

function covers(frame: HTMLElement, target: Element): boolean {
  // A menu that is closing lets the pointer through.
  if (getComputedStyle(target).pointerEvents === 'none') return false;
  const { left, top, width, height } = target.getBoundingClientRect();
  const hit = document.elementFromPoint(left + width / 2, top + height / 2);
  if (hit) return frame.contains(hit);
  // Outside the window: further down the page, or a drawer sliding in.
  for (let at: Element | null = target; at; at = at.parentElement)
    if (getComputedStyle(at).position === 'fixed') return false;
  return true;
}

/** Escape belongs to an open menu, a field or a dialog first. */
function watchLeaving(options: Options) {
  const { frame, editor, leave } = options;
  let busy = false;
  const before = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    busy = shows(options, overlays);
    // A tooltip would take the first Escape for itself.
    if (!busy && shows(options, '[role=tooltip]')) {
      event.preventDefault();
      event.stopPropagation();
      leave();
    }
  };
  const after = (event: KeyboardEvent) => {
    const { target } = event;
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    const field =
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement;
    if (busy || field || isComposingKey(event)) return;
    leave();
  };
  // The app moved on to something the editor covers. Make way for it.
  let check = 0;
  const elsewhere = ({ target }: FocusEvent) => {
    cancelAnimationFrame(check);
    if (!(target instanceof Element) || frame.contains(target)) return;
    // A menu gets the focus before it has its place above the editor.
    check = requestAnimationFrame(() => {
      if (target === document.activeElement && covers(frame, target)) leave();
    });
  };
  // Lexical drops the caret on Escape unless a command takes it first.
  const stopCommand = editor.registerCommand(
    KEY_ESCAPE_COMMAND,
    (event) => {
      if (busy || isComposingKey(event)) return false;
      event.preventDefault();
      // A dialog around the editor closes with the next Escape.
      event.stopPropagation();
      leave();
      return true;
    },
    COMMAND_PRIORITY_LOW
  );
  window.addEventListener('keydown', before, true);
  window.addEventListener('keydown', after);
  document.addEventListener('focusin', elsewhere);
  return () => {
    cancelAnimationFrame(check);
    stopCommand();
    window.removeEventListener('keydown', before, true);
    window.removeEventListener('keydown', after);
    document.removeEventListener('focusin', elsewhere);
  };
}

function keepFocus(editor: LexicalEditor, change: () => void) {
  const root = editor.getRootElement();
  const writing = root !== null && root === document.activeElement;
  change();
  if (writing) root.focus({ preventScroll: true });
}

/** Covers the window with the editor. Returns the way back. */
export function fillWindow(options: Options): () => void {
  const { frame, editor } = options;
  const scroller = editor
    .getRootElement()
    ?.closest<HTMLElement>('[data-editor-scroll]');
  const undo: (() => void)[] = [];
  keepFocus(editor, () => {
    const point = readingPoint(editor);
    const top = point?.getBoundingClientRect().top ?? 0;
    undo.push(rememberScroll(scroller ?? frame));
    undo.push(applyStyles(frame), followVisibleHeight(frame));
    undo.push(quietPage(frame));
    frame.dataset.fullscreen = '';
    undo.push(() => delete frame.dataset.fullscreen);
    // The text stays where the eyes are.
    if (point && scroller)
      scroller.scrollTop += point.getBoundingClientRect().top - top;
  });
  undo.push(watchLeaving(options));
  return () =>
    keepFocus(editor, () => {
      for (const step of undo.reverse()) step();
    });
}
