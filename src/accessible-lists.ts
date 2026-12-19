import type { LexicalEditor } from 'lexical';

export interface AccessibleElement {
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
  hasAttribute(name: string): boolean;
  removeAttribute(name: string): void;
  querySelector(selector: string): unknown;
}

export interface AccessibleRoot {
  getAttribute?(name: string): string | null;
  querySelectorAll(selector: string): ArrayLike<AccessibleElement>;
}

/**
 * Lexical gives check-list items `role="checkbox"` inside the native list
 * element. Assistive technology and axe treat that as a list with non-listitem
 * children. A `group` wrapper keeps the checkbox state and control semantics
 * without claiming the items are list entries.
 */
export function normalizeAccessibleDom(
  root: AccessibleRoot,
  tableLabel = root.getAttribute?.('data-table-label') || 'Table'
) {
  for (const list of Array.from(root.querySelectorAll('ul, ol'))) {
    const hasCheckbox = list.querySelector(':scope > li[role="checkbox"]');
    if (hasCheckbox) {
      if (list.getAttribute('role') !== 'group')
        list.setAttribute('role', 'group');
    } else if (list.getAttribute('role') === 'group') {
      list.removeAttribute('role');
    }
  }
  for (const wrapper of Array.from(root.querySelectorAll('div:has(> table)'))) {
    if (wrapper.getAttribute('tabindex') !== '0')
      wrapper.setAttribute('tabindex', '0');
    if (wrapper.getAttribute('role') !== 'region')
      wrapper.setAttribute('role', 'region');
    if (!wrapper.hasAttribute('aria-label'))
      wrapper.setAttribute('aria-label', tableLabel);
    if (wrapper.getAttribute('data-scroll-shadow-mode') !== 'auto')
      wrapper.setAttribute('data-scroll-shadow-mode', 'auto');
  }
}

export function registerAccessibleLists(editor: LexicalEditor): () => void {
  let rootObserver: MutationObserver | undefined;
  let scheduled = false;
  const schedule = (root: HTMLElement) => {
    if (scheduled) return;
    scheduled = true;
    queueMicrotask(() => {
      scheduled = false;
      if (root.isConnected) normalizeAccessibleDom(root);
    });
  };
  const attach = (root: HTMLElement | null) => {
    rootObserver?.disconnect();
    rootObserver = undefined;
    if (!root) return;
    normalizeAccessibleDom(root);
    rootObserver = new MutationObserver(() => schedule(root));
    rootObserver.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['role', 'tabindex', 'data-table-label'],
    });
  };
  return editor.registerRootListener((root, previousRoot) => {
    if (previousRoot && previousRoot !== root)
      normalizeAccessibleDom(previousRoot);
    attach(root);
  });
}
