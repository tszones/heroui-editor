'use client';

/**
 * Re-export the Lexical copy this package was built with.
 *
 * A host that registers its own nodes must construct them from this module.
 * Importing `lexical` from the host resolves a different install, and Lexical
 * rejects node classes that come from another copy.
 */

export { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
export { useLexicalNodeSelection } from '@lexical/react/useLexicalNodeSelection';
export { DRAG_DROP_PASTE } from '@lexical/rich-text';
export { $wrapNodeInElement } from '@lexical/utils';
export type {
  DOMConversionMap,
  DOMConversionOutput,
  DOMExportOutput,
  EditorConfig,
  LexicalEditor,
  LexicalNode,
  NodeKey,
  SerializedEditorState,
  SerializedLexicalNode,
} from 'lexical';
export {
  $applyNodeReplacement,
  $createParagraphNode,
  $createTextNode,
  $getNodeByKey,
  $getRoot,
  $getSelection,
  $insertNodes,
  $isNodeSelection,
  $isRangeSelection,
  $isRootOrShadowRoot,
  CLICK_COMMAND,
  COMMAND_PRIORITY_EDITOR,
  COMMAND_PRIORITY_HIGH,
  COMMAND_PRIORITY_LOW,
  DecoratorNode,
  KEY_DOWN_COMMAND,
  PASTE_COMMAND,
  REDO_COMMAND,
  UNDO_COMMAND,
} from 'lexical';
