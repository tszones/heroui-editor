import type { LexicalEditor } from 'lexical';

export interface AccessibleElement {
  scrollWidth?: number;
  clientWidth?: number;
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
  // Holds only a nested list, so inside a group it is no entry of its own.
  const wrappers = '[role="group"] > li:not([role="checkbox"])';
  for (const item of Array.from(root.querySelectorAll(wrappers)))
    if (!item.hasAttribute('role')) item.setAttribute('role', 'none');
  for (const item of Array.from(
    root.querySelectorAll(':is(ul, ol):not([role="group"]) > li[role="none"]')
  ))
    item.removeAttribute('role');
  for (const wrapper of Array.from(root.querySelectorAll('div:has(> table)')))
    labelTable(wrapper, tableLabel);
}

/**
 * A table that is wider than the page scrolls sideways, so the keyboard has to
 * reach the box around it. Any other table speaks for itself, and a box with a
 * name of its own would only be read twice and be one more stop.
 */
function labelTable(wrapper: AccessibleElement, label: string) {
  const { scrollWidth = Number.POSITIVE_INFINITY, clientWidth = 0 } = wrapper;
  const wanted = { tabindex: '0', role: 'region', 'aria-label': label };
  for (const [name, value] of Object.entries(wanted)) {
    const current = wrapper.getAttribute(name);
    if (scrollWidth <= clientWidth + 1) {
      if (current !== null) wrapper.removeAttribute(name);
    } else if (current !== value) wrapper.setAttribute(name, value);
  }
  if (wrapper.getAttribute('data-scroll-shadow-mode') !== 'auto')
    wrapper.setAttribute('data-scroll-shadow-mode', 'auto');
}

/**
 * Firefox gives the focus to the box around a table when a cell is clicked, and
 * the shortcuts of the document would not work there. Other browsers move it on
 * by themselves. The Tab key still reaches the box.
 */
function keepFocus(root: HTMLElement): () => void {
  const events = new AbortController();
  const onPress = () =>
    setTimeout(() => {
      const { activeElement } = root.ownerDocument;
      if (!activeElement || activeElement === root) return;
      if (!root.isContentEditable || !root.contains(activeElement)) return;
      if (activeElement.matches('div:has(> table)'))
        root.focus({ preventScroll: true });
    });
  root.addEventListener('mousedown', onPress, { signal: events.signal });
  return () => events.abort();
}

export function registerAccessibleLists(editor: LexicalEditor): () => void {
  let rootObserver: MutationObserver | undefined;
  let sizes: ResizeObserver | undefined;
  let release: (() => void) | undefined;
  let scheduled = false;
  const schedule = (root: HTMLElement) => {
    if (scheduled) return;
    scheduled = true;
    queueMicrotask(() => {
      scheduled = false;
      if (!root.isConnected) return;
      normalizeAccessibleDom(root);
      for (const table of root.querySelectorAll('table')) sizes?.observe(table);
    });
  };
  const attach = (root: HTMLElement | null) => {
    rootObserver?.disconnect();
    rootObserver = undefined;
    sizes?.disconnect();
    sizes = undefined;
    release?.();
    release = undefined;
    if (!root) return;
    release = keepFocus(root);
    if (typeof ResizeObserver !== 'undefined') {
      sizes = new ResizeObserver(() => schedule(root));
      sizes.observe(root);
    }
    schedule(root);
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
