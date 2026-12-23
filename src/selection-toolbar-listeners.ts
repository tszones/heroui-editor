import { mergeRegister } from '@lexical/utils';
import {
  COMMAND_PRIORITY_HIGH,
  COMMAND_PRIORITY_LOW,
  KEY_DOWN_COMMAND,
  KEY_ESCAPE_COMMAND,
  type LexicalEditor,
} from 'lexical';
import { SHOW_LINK_FIELD_COMMAND } from './link-command.ts';
import { followScroll } from './scroll-reach.ts';
import type { SelectionToolbarFocus } from './selection-toolbar-focus.ts';

interface Listeners {
  down: (event: PointerEvent) => void;
  up: (event: PointerEvent) => void;
  focus: () => void;
  view: () => void;
  place: SelectionToolbarFocus;
}

/** Page events the toolbar reacts to. Returns the cleanup. */
export function listen(listeners: Listeners): () => void {
  const { down, up, focus, view, place } = listeners;
  const { root, isMovedBy, onKey } = place;
  const events = new AbortController();
  const options = { signal: events.signal, capture: true, passive: true };
  window.addEventListener('pointerdown', down, options);
  window.addEventListener('pointerup', up, options);
  window.addEventListener('pointercancel', up, options);
  window.addEventListener('focusin', focus, options);
  window.addEventListener('focusout', focus, options);
  followScroll({ root, isMovedBy, follow: view, signal: events.signal });
  window.addEventListener('resize', view, options);
  window.addEventListener('keydown', onKey, { ...options, passive: false });
  document.addEventListener('selectionchange', focus, options);
  window.visualViewport?.addEventListener('resize', view, options);
  window.visualViewport?.addEventListener('scroll', view, options);
  return () => events.abort();
}

/** Editor events the toolbar reacts to. Returns the cleanup. */
export function registerToolbarCommands(
  editor: LexicalEditor,
  handlers: {
    update: (change: { tags: ReadonlySet<string> }) => void;
    editable: () => void;
    key: (event: KeyboardEvent) => boolean;
    escape: (event: KeyboardEvent) => boolean;
    link: () => boolean;
  }
): () => void {
  return mergeRegister(
    editor.registerUpdateListener(handlers.update),
    editor.registerEditableListener(handlers.editable),
    editor.registerCommand(
      KEY_DOWN_COMMAND,
      handlers.key,
      COMMAND_PRIORITY_HIGH
    ),
    editor.registerCommand(
      KEY_ESCAPE_COMMAND,
      handlers.escape,
      COMMAND_PRIORITY_LOW
    ),
    // Before the field beside the fixed toolbar.
    editor.registerCommand(
      SHOW_LINK_FIELD_COMMAND,
      handlers.link,
      COMMAND_PRIORITY_HIGH
    )
  );
}

/** Reports a new panel size and menus opening or closing inside it. */
export function watchPanel(
  panel: HTMLElement,
  onResize: () => void,
  onMenus: () => void
): () => void {
  const resize = new ResizeObserver(onResize);
  resize.observe(panel);
  const menus = new MutationObserver(onMenus);
  menus.observe(panel, {
    subtree: true,
    attributes: true,
    attributeFilter: ['aria-expanded'],
  });
  return () => {
    resize.disconnect();
    menus.disconnect();
  };
}
