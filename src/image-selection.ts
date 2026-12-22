import {
  $createNodeSelection,
  $getNearestNodeFromDOMNode,
  $getSelection,
  $isNodeSelection,
  $setSelection,
  CLICK_COMMAND,
  COMMAND_PRIORITY_LOW,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';
import { $selectImage } from './image-commands.ts';
import { $getImageNode, $isImageNode } from './image-query.ts';

/** Selects this block the way a click does. False when it is no image. */
export function selectImage(
  editor: LexicalEditor,
  key: NodeKey | undefined
): boolean {
  const image = key && editor.read(() => $getImageNode(key));
  if (image) editor.update(() => $selectImage(image));
  return Boolean(image);
}

/** A click selects the block so Lexical can copy, cut or delete it. */
export function registerImageSelection(editor: LexicalEditor) {
  return editor.registerCommand(
    CLICK_COMMAND,
    (event) => {
      const target = event.target;
      if (!editor.isEditable() || !(target instanceof Element)) return false;
      if (!target.closest('img, [role="img"]')) return false;
      const node = $getNearestNodeFromDOMNode(target);
      if (!$isImageNode(node)) return false;
      const current = $getSelection();
      const selection =
        event.shiftKey && $isNodeSelection(current)
          ? current
          : $createNodeSelection();
      selection.add(node.getKey());
      $setSelection(selection);
      return true;
    },
    COMMAND_PRIORITY_LOW
  );
}

/**
 * With a block selected the browser still draws a caret, at the start of the
 * text when the editor has just received focus.
 */
export function registerHiddenCaret(editor: LexicalEditor) {
  return editor.registerUpdateListener(({ editorState }) => {
    const root = editor.getRootElement();
    if (!root) return;
    const block = editorState.read(() => $isNodeSelection($getSelection()));
    const color = block ? 'transparent' : '';
    if (root.style.caretColor !== color) root.style.caretColor = color;
  });
}
