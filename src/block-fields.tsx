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
import { focusIfNew } from './block-focus-new.ts';
import { useEditorComposer } from './use-editor-instance.ts';

/** From a field of a block back to the document. */
function leaveField(
  editor: LexicalEditor,
  key: NodeKey,
  side: 'start' | 'end' | 'text' | 'back'
): void {
  // Read first: with the focus, the browser moves the caret to the start.
  const before =
    side === 'back' && editor.getEditorState().read($getSelection)?.clone();
  editor.getRootElement()?.focus({ preventScroll: true });
  // What the field changed, also on blur, is saved first. That update leaves the
  // caret of the page alone, and together with it this one would as well.
  editor.read(() => {});
  editor.update(() => {
    const node = $getNodeByKey(key);
    if (before) {
      $setSelection(before);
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

/**
 * Lexical reads its selection from the page before text goes in, and in a field
 * it finds none. Without this, typing there loses the caret of the document.
 */
function keepCaret(block: HTMLElement): void {
  block.addEventListener('beforeinput', (event) => {
    const { target } = event;
    if (
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement
    )
      event.stopPropagation();
  });
}

/** For a block that was just drawn. */
export function enterFields(
  editor: LexicalEditor,
  key: NodeKey,
  block: HTMLElement | null
): void {
  if (!block) return;
  keepCaret(block);
  focusIfNew(editor, key, block);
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
      // From the toolbar the caret goes back to where it was.
      const side = isNext ? 'text' : 'start';
      leaveField(editor, key, isTool ? 'back' : side);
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
  const editor = useEditorComposer();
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
