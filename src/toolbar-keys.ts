import {
  COMMAND_PRIORITY_BEFORE_EDITOR,
  KEY_DOWN_COMMAND,
  type LexicalEditor,
} from 'lexical';
import {
  type FocusEvent as ReactFocusEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
  useCallback,
} from 'react';
import { stepPast } from './focus-step.ts';
import { returnToEditor } from './return-to-editor.ts';
import { isTabbing } from './tabbing.ts';
import { revealToolbarControl } from './toolbar-reveal.ts';

/** Fields need these keys themselves. */
const FIELDS = 'input, textarea, select, [contenteditable="true"]';

function toolbarControls(container: HTMLElement) {
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
    )
  ).filter((element) => element.getClientRects().length > 0);
}

/** The control each toolbar was left at, for the next time it gets focus. */
const lastControl = new WeakMap<HTMLElement, HTMLElement>();

function focusControl(container: HTMLElement, control: HTMLElement) {
  control.focus({ preventScroll: true });
  revealToolbarControl(container, control);
}

/** Where the keyboard enters a toolbar. */
function entryOf(container: HTMLElement): HTMLElement | undefined {
  const controls = toolbarControls(container);
  const last = lastControl.get(container);
  return last && controls.includes(last) ? last : controls[0];
}

/**
 * A toolbar is one stop for Tab, which goes to the control used last. Only for
 * Tab: moving focus for a click would scroll the rail under the pointer and
 * drop the click on the wrong button.
 */
export function onToolbarFocus(event: ReactFocusEvent<HTMLElement>) {
  const { currentTarget: container, target, relatedTarget } = event;
  // Focus inside a portalled menu reaches the toolbar through React.
  if (!container.contains(target)) return;
  const isInside =
    relatedTarget instanceof Node && container.contains(relatedTarget);
  if (!isInside && isTabbing(container.ownerDocument)) {
    const entry = entryOf(container);
    if (entry && entry !== target) return focusControl(container, entry);
  }
  lastControl.set(container, target as HTMLElement);
}

function nextControl(
  key: string,
  controls: HTMLElement[],
  index: number,
  isReversed: boolean
): HTMLElement | undefined {
  const last = controls.length - 1;
  const forward = isReversed ? 'ArrowLeft' : 'ArrowRight';
  const back = isReversed ? 'ArrowRight' : 'ArrowLeft';
  if (key === forward) return controls[Math.min(index + 1, last)];
  if (key === back) return controls[Math.max(index - 1, 0)];
  if (key === 'Home') return controls[0];
  if (key === 'End') return controls[last];
  return undefined;
}

/** Arrow keys, Home and End go between the controls of a row. */
export function moveInToolbar(event: ReactKeyboardEvent<HTMLElement>) {
  const { currentTarget: container, target, key } = event;
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (!(target instanceof HTMLElement) || target.closest(FIELDS)) return;
  const controls = toolbarControls(container);
  const index = controls.indexOf(target);
  if (index === -1) return;
  const isReversed = getComputedStyle(container).direction === 'rtl';
  const next = nextControl(key, controls, index, isReversed);
  if (!next) return;
  event.preventDefault();
  event.stopPropagation();
  focusControl(container, next);
}

/** Escape closes an open tooltip first, and React Aria does that. */
const hasTooltip = (control: Element) =>
  (control.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .some((id) => document.getElementById(id)?.role === 'tooltip');

export function onToolbarKeyDown(
  event: ReactKeyboardEvent<HTMLElement>,
  editor: LexicalEditor
) {
  const { currentTarget: container, target, key } = event;
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  // A menu of the toolbar is somewhere else on the page.
  if (!(target instanceof HTMLElement) || !container.contains(target)) return;
  if (key === 'Tab') return stepPast(container, event.shiftKey);
  if (target.closest(FIELDS)) return;
  if (key === 'Escape') {
    if (hasTooltip(target)) return;
    event.preventDefault();
    return returnToEditor(editor);
  }
  moveInToolbar(event);
}

/** Alt+F10 goes from the text to the toolbar. */
export function registerToolbarShortcut(
  editor: LexicalEditor,
  container: HTMLElement
): () => void {
  // From here on it knows whether Tab moved the focus.
  isTabbing(container.ownerDocument);
  return editor.registerCommand(
    KEY_DOWN_COMMAND,
    (event) => {
      if (event.key !== 'F10' || !event.altKey) return false;
      const entry = entryOf(container);
      if (!entry) return false;
      event.preventDefault();
      focusControl(container, entry);
      return true;
    },
    // After the selection toolbar and the styles of the block.
    COMMAND_PRIORITY_BEFORE_EDITOR
  );
}

/**
 * The keyboard in a fixed toolbar. Alt+F10 goes there from the text, arrow
 * keys, Home and End move between the controls, and Escape goes back.
 */
export function useToolbarKeys(
  editor: LexicalEditor,
  toolbar?: RefObject<HTMLDivElement | null>
) {
  const ref = useCallback(
    (container: HTMLDivElement | null) => {
      if (toolbar) toolbar.current = container;
      if (!container) return;
      const unregister = registerToolbarShortcut(editor, container);
      return () => {
        unregister();
        if (toolbar) toolbar.current = null;
      };
    },
    [editor, toolbar]
  );
  return {
    ref,
    onFocusCapture: onToolbarFocus,
    onKeyDownCapture: (event: ReactKeyboardEvent<HTMLElement>) =>
      onToolbarKeyDown(event, editor),
  };
}
