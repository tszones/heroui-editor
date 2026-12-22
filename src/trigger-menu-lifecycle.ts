import type { LexicalEditor } from 'lexical';
import { registerViewportDismiss } from './viewport-dismiss.ts';

export type AriaRoot = Pick<
  HTMLElement,
  'getAttribute' | 'setAttribute' | 'removeAttribute'
>;

export function clearMenuAria(root: AriaRoot | null, id: string) {
  if (root?.getAttribute('aria-controls') !== id) return;
  root.removeAttribute('aria-controls');
  root.removeAttribute('aria-activedescendant');
}

export function setMenuAria(root: AriaRoot, id: string, active: string | null) {
  root.setAttribute('aria-controls', id);
  if (active) root.setAttribute('aria-activedescendant', active);
  else root.removeAttribute('aria-activedescendant');
}

/** Rebind focus/IME listeners when Lexical replaces the contenteditable root. */
export function registerMenuRoot(
  editor: LexicalEditor,
  close: () => void,
  panel: { current: HTMLElement | null },
  id: string,
  syncAria: (root: HTMLElement | null) => void
) {
  const blur = (event: FocusEvent) => {
    if (
      event.relatedTarget instanceof Node &&
      panel.current?.contains(event.relatedTarget)
    )
      return;
    close();
  };
  return editor.registerRootListener((root, previous) => {
    previous?.removeEventListener('blur', blur);
    previous?.removeEventListener('compositionstart', close);
    clearMenuAria(previous, id);
    if (previous) close();
    root?.addEventListener('blur', blur);
    root?.addEventListener('compositionstart', close);
    syncAria(root);
  });
}

export function registerMenuViewport(
  close: () => void,
  panel: { current: HTMLElement | null },
  hasMoved: () => boolean,
  isHeld: () => boolean
) {
  return typeof window === 'undefined'
    ? () => {}
    : registerViewportDismiss(close, panel, hasMoved, isHeld);
}
