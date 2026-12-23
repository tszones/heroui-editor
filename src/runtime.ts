'use client';

/**
 * Re-export the Lexical copy this package was built with.
 *
 * A host that registers its own nodes must construct them from this module.
 * Importing `lexical` from the host resolves a different install, and Lexical
 * rejects node classes that come from another copy.
 */

export { $createCodeNode, $isCodeNode } from '@lexical/code';
export { LinkExtension } from '@lexical/link';
export {
  $createListItemNode,
  $createListNode,
  $isListItemNode,
  $isListNode,
} from '@lexical/list';
export {
  $convertFromMarkdownString,
  $convertToMarkdownString,
} from '@lexical/markdown';
export { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
export { ContentEditable } from '@lexical/react/LexicalContentEditable';
export { LexicalExtensionComposer } from '@lexical/react/LexicalExtensionComposer';
export { useLexicalNodeSelection } from '@lexical/react/useLexicalNodeSelection';
export {
  $createHeadingNode,
  $createQuoteNode,
  $isHeadingNode,
  $isQuoteNode,
  DRAG_DROP_PASTE,
} from '@lexical/rich-text';
export { $setBlocksType } from '@lexical/selection';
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
  $create,
  $createParagraphNode,
  $createTextNode,
  $getNodeByKey,
  $getRoot,
  $getSelection,
  $getState,
  $insertNodes,
  $isNodeSelection,
  $isRangeSelection,
  $isRootOrShadowRoot,
  $setState,
  CLICK_COMMAND,
  COMMAND_PRIORITY_EDITOR,
  COMMAND_PRIORITY_HIGH,
  COMMAND_PRIORITY_LOW,
  configExtension,
  createState,
  DecoratorNode,
  defineExtension,
  KEY_DOWN_COMMAND,
  PASTE_COMMAND,
  ParagraphNode,
  REDO_COMMAND,
  TextNode,
  UNDO_COMMAND,
} from 'lexical';
