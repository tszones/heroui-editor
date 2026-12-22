import type { LexicalEditor } from 'lexical';
import { isComposingKey } from './ime.ts';
import { returnToEditor } from './selection-toolbar-session.ts';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface PanelGroup {
  panels: Set<HTMLElement>;
  stop: () => void;
}

const groups = new WeakMap<LexicalEditor, PanelGroup>();

const isShown = (element: HTMLElement) =>
  element.getClientRects().length > 0 &&
  getComputedStyle(element).visibility !== 'hidden';

/** Runs once the panel is visible, or not at all if it closes first. */
export function whenShown(panel: HTMLElement, run: () => void): void {
  requestAnimationFrame(() => {
    if (!panel.isConnected) return;
    if (isShown(panel)) run();
    else whenShown(panel, run);
  });
}

/**
 * A panel that starts out open leaves the focus alone. Asking for it from the
 * text, as with a shortcut, moves there: typing must not go on in the document.
 */
export function takesFocus(editor: LexicalEditor, keepOpen: boolean): boolean {
  if (!keepOpen) return true;
  const places = [
    editor.getRootElement(),
    ...(groups.get(editor)?.panels ?? []),
  ];
  return places.some((place) => place?.contains(document.activeElement));
}

/** Moves focus into a panel: its current item, else its first control. */
export function focusPanel(panel: HTMLElement): void {
  const items = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    isShown
  );
  const current =
    items.find((item) => item.dataset.autofocus !== undefined) ??
    items.find((item) => item.getAttribute('aria-current') === 'true');
  (current ?? items[0] ?? panel).focus({ preventScroll: true });
}

/** F6 and Shift+F6 go around the text and its open panels. */
function cycle(editor: LexicalEditor, event: KeyboardEvent) {
  if (event.key !== 'F6' || event.ctrlKey || event.metaKey || event.altKey)
    return;
  if (event.defaultPrevented || isComposingKey(event)) return;
  const panels = [...(groups.get(editor)?.panels ?? [])]
    .filter(isShown)
    .sort((a, b) =>
      a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
    );
  if (panels.length === 0) return;
  event.preventDefault();
  event.stopPropagation();
  const active = panels.findIndex((panel) =>
    panel.contains(document.activeElement)
  );
  const from = active < 0 && event.shiftKey ? panels.length : active;
  const next = panels[from + (event.shiftKey ? -1 : 1)];
  if (next) focusPanel(next);
  else returnToEditor(editor);
}

function groupOf(editor: LexicalEditor): PanelGroup {
  const existing = groups.get(editor);
  if (existing) return existing;
  const onKey = (event: KeyboardEvent) => cycle(editor, event);
  const stop = editor.registerRootListener((root, previous) => {
    previous?.removeEventListener('keydown', onKey);
    root?.addEventListener('keydown', onKey);
  });
  const group = { panels: new Set<HTMLElement>(), stop };
  groups.set(editor, group);
  return group;
}

/** A menu of the panel is portalled; its trigger tells whether it is open. */
const hasOpenMenu = (panel: HTMLElement) =>
  panel.querySelector('[aria-haspopup][aria-expanded="true"]') !== null;

/**
 * A pressed button may be gone afterwards, like "Try again" once it worked.
 * The keyboard stays in the panel, or goes back to the text with it.
 */
function keepFocus(editor: LexicalEditor, panel: HTMLElement) {
  let last: Element | null = null;
  const isLost = () =>
    last !== null &&
    !last.isConnected &&
    (document.activeElement ?? document.body) === document.body;
  const onFocus = () => {
    last = document.activeElement;
  };
  const onBlur = (event: FocusEvent) => {
    // Going somewhere else on purpose, not because the control went away.
    if (last?.isConnected && event.target === last && document.hasFocus())
      queueMicrotask(() => {
        if (last?.isConnected) last = null;
      });
  };
  const observer = new MutationObserver(() => {
    if (isLost()) panel.focus({ preventScroll: true });
  });
  observer.observe(panel, { childList: true, subtree: true });
  panel.addEventListener('focusin', onFocus);
  panel.addEventListener('focusout', onBlur);
  return () => {
    observer.disconnect();
    panel.removeEventListener('focusin', onFocus);
    panel.removeEventListener('focusout', onBlur);
    queueMicrotask(() => {
      if (!panel.isConnected && isLost()) returnToEditor(editor);
    });
  };
}

/**
 * Makes a panel reachable with F6 for as long as it is on the page. Escape
 * inside it runs `onEscape`, before an open tooltip could swallow the key.
 */
export function registerPanel(
  editor: LexicalEditor,
  panel: HTMLElement,
  onEscape: () => void
) {
  const leave = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || isComposingKey(event)) return;
    if (!panel.contains(document.activeElement) || hasOpenMenu(panel)) return;
    event.preventDefault();
    event.stopPropagation();
    onEscape();
  };
  window.addEventListener('keydown', leave, true);
  const release = keepFocus(editor, panel);
  const group = groupOf(editor);
  const onKey = (event: KeyboardEvent) => cycle(editor, event);
  group.panels.add(panel);
  panel.addEventListener('keydown', onKey);
  return () => {
    release();
    window.removeEventListener('keydown', leave, true);
    panel.removeEventListener('keydown', onKey);
    group.panels.delete(panel);
    if (group.panels.size > 0) return;
    group.stop();
    groups.delete(editor);
  };
}
