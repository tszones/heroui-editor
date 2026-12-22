import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
  $createNodeSelection,
  $getNodeByKey,
  $getSelection,
  $isElementNode,
  $setSelection,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';
import type { FocusEvent, KeyboardEvent } from 'react';

/** From a field of a block back to the document. */
function leaveField(
  editor: LexicalEditor,
  key: NodeKey,
  side: 'start' | 'end' | 'text' | 'back'
): void {
  editor.getRootElement()?.focus({ preventScroll: true });
  editor.update(() => {
    const node = $getNodeByKey(key);
    const before = side === 'back' && $getSelection();
    if (before) {
      $setSelection(before.clone());
      return;
    }
    if ($isElementNode(node)) {
      // A label is written on at its end, longer text from its first line.
      const isStart = side === 'text' ? node.isShadowRoot() : side === 'start';
      if (isStart) node.selectStart();
      else node.selectEnd();
      return;
    }
    const selection = $createNodeSelection();
    selection.add(key);
    $setSelection(selection);
  });
}

const stopOf = (block: Element) =>
  block.querySelector<HTMLElement>('[data-block-stop]');

/** A one-line field in front of the text of this very block. */
function leadsToText(block: Element, field: EventTarget): boolean {
  const stop = stopOf(block);
  return (
    field instanceof HTMLInputElement &&
    !/^(?:button|checkbox|radio|submit)$/.test(field.type) &&
    stop !== null &&
    (stop.compareDocumentPosition(field) & Node.DOCUMENT_POSITION_PRECEDING) > 0
  );
}

/** Escape and Enter leave a field, and Tab finds the text while a field has the focus. */
export function fieldEvents(editor: LexicalEditor, key: NodeKey) {
  return {
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      const { currentTarget, target, nativeEvent } = event;
      const isNext =
        event.key === 'Enter' && leadsToText(currentTarget, target);
      if ((event.key !== 'Escape' && !isNext) || event.defaultPrevented) return;
      // Popovers of the block are elsewhere in the page and close themselves.
      if (nativeEvent.isComposing || !currentTarget.contains(target as Node))
        return;
      event.preventDefault();
      event.stopPropagation();
      const isTool =
        target instanceof Element && target.closest('[data-block-toolbar]');
      const side = isTool ? 'back' : 'start';
      leaveField(editor, key, isNext ? 'text' : side);
    },
    onFocus: ({ currentTarget }: FocusEvent<HTMLElement>) => {
      const stop = stopOf(currentTarget);
      if (stop) stop.tabIndex = 0;
    },
    onBlur: ({ currentTarget }: FocusEvent<HTMLElement>) => {
      const stop = stopOf(currentTarget);
      if (stop) stop.tabIndex = -1;
    },
  };
}

/**
 * Text in the editor is no tab stop of its own, so Tab would run from the field
 * above it to the button below it. This stands in for it.
 */
export function TextStop({ blockKey }: { blockKey: NodeKey }) {
  const [editor] = useLexicalComposerContext();
  return (
    <span
      data-block-stop=""
      className="absolute size-0"
      contentEditable={false}
      tabIndex={-1}
      onFocus={(event) => {
        event.stopPropagation();
        const { relatedTarget, currentTarget } = event;
        const isBelow =
          relatedTarget instanceof Node &&
          currentTarget.compareDocumentPosition(relatedTarget) &
            Node.DOCUMENT_POSITION_FOLLOWING;
        leaveField(editor, blockKey, isBelow ? 'end' : 'start');
      }}
    />
  );
}
