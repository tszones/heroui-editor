import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
  $createNodeSelection,
  $getNodeByKey,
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
  side: 'start' | 'end'
): void {
  editor.getRootElement()?.focus({ preventScroll: true });
  editor.update(() => {
    const node = $getNodeByKey(key);
    if ($isElementNode(node)) {
      if (side === 'start') node.selectStart();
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

/** Escape leaves a field, and Tab finds the text while a field has the focus. */
export function fieldEvents(editor: LexicalEditor, key: NodeKey) {
  return {
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      const { currentTarget, target, nativeEvent } = event;
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      // Popovers of the block are elsewhere in the page and close themselves.
      if (nativeEvent.isComposing || !currentTarget.contains(target as Node))
        return;
      event.preventDefault();
      event.stopPropagation();
      leaveField(editor, key, 'start');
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
