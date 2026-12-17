import { $getNearestNodeFromDOMNode, type LexicalEditor } from 'lexical';
import { type RefObject, useRef, useState } from 'react';
import type { HoveredBlock } from './block-gutter.tsx';

/** Direct child of the editable root that contains `target`. */
export function blockElementAt(
  target: EventTarget | null,
  root: HTMLElement | null
): HTMLElement | null {
  if (!root || !(target instanceof HTMLElement)) return null;

  let element: HTMLElement | null = target;
  while (element && element.parentElement !== root) {
    if (element === root) return null;
    element = element.parentElement;
  }
  return element;
}

/** Lexical key for a block element, cached per DOM node. */
export function useBlockKeys(editor: LexicalEditor) {
  const cache = useRef(new WeakMap<HTMLElement, string>());

  return (element: HTMLElement): string => {
    const cached = cache.current.get(element);
    if (cached) return cached;

    // `$getNearestNodeFromDOMNode` needs the editor in context; without the
    // option Lexical only sets the active state, not the active editor.
    const key =
      editor
        .getEditorState()
        .read(() => $getNearestNodeFromDOMNode(element)?.getKey(), {
          editor,
        }) ?? '';
    if (key) cache.current.set(element, key);
    return key;
  };
}

export function useMeasure(
  containerRef: RefObject<HTMLDivElement | null>,
  editor: LexicalEditor
) {
  return (element: HTMLElement) => {
    const container = containerRef.current;
    if (!container) return null;
    const rect = element.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    return {
      top: rect.top - containerRect.top + container.scrollTop,
      height: rect.height,
      // Use the document column, not the block's semantic list/paragraph indent.
      start: (() => {
        const root = editor.getRootElement();
        if (!root) return 0;
        const box = root.getBoundingClientRect();
        return getComputedStyle(root).direction === 'rtl'
          ? containerRect.right - box.right
          : box.left - containerRect.left;
      })(),
    };
  };
}

export function useBlockHover({
  editor,
  containerRef,
  enabled,
  isBlocked,
}: {
  editor: LexicalEditor;
  containerRef: RefObject<HTMLDivElement | null>;
  enabled: boolean;
  isBlocked: () => boolean;
}) {
  const [hover, setHover] = useState<HoveredBlock | null>(null);
  const keyOf = useBlockKeys(editor);
  const measure = useMeasure(containerRef, editor);

  const activate = (target: EventTarget | null) => {
    if (!enabled || isBlocked() || !(target instanceof HTMLElement)) return;
    if (target.closest('[data-block-gutter]')) return;

    const root = editor.getRootElement();
    // Menus and toolbars render in portals; ignore them so hovering a menu does
    // not drop the block the gutter belongs to.
    if (!root || !root.contains(target)) return;

    const block = blockElementAt(
      target === root ? root.firstElementChild : target,
      root
    );
    if (!block) return;

    const box = measure(block);
    const key = keyOf(block);
    if (!box || !key) return;

    setHover((current) =>
      current &&
      current.key === key &&
      current.top === box.top &&
      current.height === box.height &&
      current.start === box.start
        ? current
        : { key, ...box }
    );
  };

  return {
    hover,
    onPointerMove: (event: PointerEvent) => activate(event.target),
    onFocus: () => {
      const root = editor.getRootElement();
      const anchor = root?.ownerDocument.getSelection()?.anchorNode;
      const target =
        anchor instanceof HTMLElement ? anchor : anchor?.parentElement;
      activate(target && root?.contains(target) ? target : root);
    },
    refresh: () =>
      setHover((current) => {
        const element = current && editor.getElementByKey(current.key);
        const box = element && measure(element);
        return current && box ? { key: current.key, ...box } : null;
      }),
    onPointerLeave: () => {
      const container = containerRef.current;
      if (
        !isBlocked() &&
        !container?.contains(container.ownerDocument.activeElement)
      )
        setHover(null);
    },
  };
}
