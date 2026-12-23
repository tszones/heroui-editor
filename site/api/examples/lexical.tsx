import {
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
  $wrapNodeInElement,
  CLICK_COMMAND,
  COMMAND_PRIORITY_EDITOR,
  COMMAND_PRIORITY_HIGH,
  COMMAND_PRIORITY_LOW,
  configExtension,
  DecoratorNode,
  type DOMConversionMap,
  type DOMConversionOutput,
  type DOMExportOutput,
  DRAG_DROP_PASTE,
  type EditorConfig,
  KEY_DOWN_COMMAND,
  type LexicalEditor,
  type LexicalNode,
  LinkExtension,
  type NodeKey,
  PASTE_COMMAND,
  REDO_COMMAND,
  type SerializedEditorState,
  type SerializedLexicalNode,
  UNDO_COMMAND,
  useLexicalComposerContext,
  useLexicalNodeSelection,
} from 'heroui-editor/runtime';
import {
  registerTablePlugin,
  TableCellNode,
  TableNode,
  TableRowNode,
} from 'heroui-editor/table';
import type { JSX } from 'react';
import { editor, key, save, show } from './your-app.ts';

// #region $getRoot $createParagraphNode $createTextNode
export function addLine(text: string) {
  editor.update(() => {
    const line = $createParagraphNode().append($createTextNode(text));
    $getRoot().append(line);
  });
}
// #endregion

// #region $getSelection $isRangeSelection $isNodeSelection
export function selectedText() {
  return editor.read(() => {
    const selection = $getSelection();
    if ($isNodeSelection(selection))
      return `${selection.getNodes().length} blocks`;
    return $isRangeSelection(selection) ? selection.getTextContent() : '';
  });
}
// #endregion

export function insertNodes() {
  // #region $insertNodes
  editor.update(() => $insertNodes([$createTextNode('Hello')]));
  // #endregion
  // #region $wrapNodeInElement $isRootOrShadowRoot
  editor.update(() => {
    const text = $createTextNode('Hello');
    $insertNodes([text]);
    if ($isRootOrShadowRoot(text.getParentOrThrow()))
      $wrapNodeInElement(text, $createParagraphNode).selectEnd();
  });
  // #endregion
  // #region $getNodeByKey NodeKey LexicalNode
  const read = (key: NodeKey): LexicalNode | null => $getNodeByKey(key);
  editor.update(() => read(key)?.remove());
  // #endregion
}

export function commands() {
  // #region UNDO_COMMAND REDO_COMMAND
  editor.dispatchCommand(UNDO_COMMAND, undefined);
  editor.dispatchCommand(REDO_COMMAND, undefined);
  // #endregion
  // #region KEY_DOWN_COMMAND COMMAND_PRIORITY_HIGH
  const stop = editor.registerCommand(
    KEY_DOWN_COMMAND,
    (event) => {
      if (!event.ctrlKey || event.key !== 's') return false;
      event.preventDefault();
      save(editor.getEditorState().toJSON());
      return true;
    },
    COMMAND_PRIORITY_HIGH
  );
  // #endregion
  // #region CLICK_COMMAND PASTE_COMMAND DRAG_DROP_PASTE COMMAND_PRIORITY_LOW COMMAND_PRIORITY_EDITOR
  editor.registerCommand(
    CLICK_COMMAND,
    ({ target }) => {
      show(target);
      return false;
    },
    COMMAND_PRIORITY_LOW
  );
  editor.registerCommand(PASTE_COMMAND, () => false, COMMAND_PRIORITY_LOW);
  editor.registerCommand(
    DRAG_DROP_PASTE,
    (files) => {
      save(files);
      return true;
    },
    COMMAND_PRIORITY_EDITOR
  );
  // #endregion
  return stop;
}

// #region useLexicalComposerContext LexicalEditor SerializedEditorState
export function SaveButton() {
  const [editor] = useLexicalComposerContext();
  const read = (from: LexicalEditor): SerializedEditorState =>
    from.getEditorState().toJSON();
  return (
    <button type="button" onClick={() => save(read(editor))}>
      Save
    </button>
  );
}
// #endregion

// #region useLexicalNodeSelection
export function Card({ nodeKey }: { nodeKey: NodeKey }) {
  const [isSelected, setSelected] = useLexicalNodeSelection(nodeKey);
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={() => setSelected(!isSelected)}
    >
      Card
    </button>
  );
}
// #endregion

// #region DecoratorNode EditorConfig SerializedLexicalNode DOMConversionMap DOMConversionOutput DOMExportOutput $applyNodeReplacement
export class StampNode extends DecoratorNode<JSX.Element> {
  static getType() {
    return 'stamp';
  }
  static clone(node: StampNode) {
    return new StampNode(node.__key);
  }
  static importJSON(_: SerializedLexicalNode) {
    return $createStampNode();
  }
  static importDOM(): DOMConversionMap {
    const conversion = (): DOMConversionOutput => ({
      node: $createStampNode(),
    });
    return { 'x-stamp': () => ({ conversion, priority: 0 }) };
  }
  createDOM({ theme }: EditorConfig) {
    const element = document.createElement('span');
    element.className = theme.hashtag ?? '';
    return element;
  }
  updateDOM() {
    return false;
  }
  exportDOM(): DOMExportOutput {
    return { element: document.createElement('x-stamp') };
  }
  decorate() {
    return <span>Approved</span>;
  }
}

export function $createStampNode() {
  return $applyNodeReplacement(new StampNode());
}
// #endregion

export function tables() {
  // #region registerTablePlugin
  const stop = registerTablePlugin(editor);
  // #endregion
  // #region TableNode TableRowNode TableCellNode
  const columns = editor.read(() => {
    const table = $getNodeByKey(key);
    return table instanceof TableNode ? table.getColumnCount() : 0;
  });
  show(editor.hasNodes([TableNode, TableRowNode, TableCellNode]));
  // #endregion
  return { stop, columns };
}

// #region LinkExtension configExtension
export const externalLinks = configExtension(LinkExtension, {
  attributes: { target: '_blank' },
});
// #endregion
