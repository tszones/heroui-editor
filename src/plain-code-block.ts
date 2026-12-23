import { $isCodeNode, CodeHighlightNode, CodeNode } from '@lexical/code';
import { registerCodeIndentation } from '@lexical/code-core';
import { LexicalBuilder } from '@lexical/extension';
import { mergeRegister } from '@lexical/utils';
import {
  $createParagraphNode,
  $getSelection,
  $isLineBreakNode,
  $isRangeSelection,
  COMMAND_PRIORITY_LOW,
  defineExtension,
  KEY_ENTER_COMMAND,
  type LexicalEditor,
  TabNode,
} from 'lexical';
import { unlessPresent } from './lexical-peer.ts';

const lexicalCode = '@lexical/code';

/** Enter on the second empty line at the end leaves the code block. */
function $leaveCode(): boolean {
  const selection = $getSelection();
  if (!$isRangeSelection(selection) || !selection.isCollapsed()) return false;
  const { type, offset } = selection.anchor;
  const code = type === 'element' ? selection.anchor.getNode() : null;
  if (!$isCodeNode(code)) return false;
  const size = code.getChildrenSize();
  if (offset !== size || !code.getChildren().slice(-2).every($isLineBreakNode))
    return false;
  if (size < 2) return false;
  const paragraph = $createParagraphNode();
  code.splice(size - 2, 2, []).insertAfter(paragraph, false);
  paragraph.select();
  return true;
}

function registerCode(editor: LexicalEditor): () => void {
  // A code node asks for Lexical's extension by name. Without an answer it
  // handles Enter once more by itself and warns in the console.
  const names = LexicalBuilder.maybeFromEditor(editor)?.extensionNameMap;
  const own = names?.get(codeExtension.name);
  if (own) names?.set(lexicalCode, own);
  return mergeRegister(
    editor.registerCommand(
      KEY_ENTER_COMMAND,
      (event) => {
        if (!$leaveCode()) return false;
        event?.preventDefault();
        return true;
      },
      COMMAND_PRIORITY_LOW
    ),
    editor.registerNodeTransform(TabNode, (node) => {
      if (node.getFormat() !== 0 && $isCodeNode(node.getParent()))
        node.setFormat(0);
    })
  );
}

/** Lexical's `CodeExtension`. See `lexical-peer.ts`. */
export const codeExtension = defineExtension({
  name: '@heroui-editor/code',
  nodes: () => [CodeNode, CodeHighlightNode],
  register: unlessPresent(lexicalCode, registerCode),
});

/** Lexical's `CodeIndentExtension`. */
export const codeIndentExtension = defineExtension({
  name: '@heroui-editor/code-indent',
  dependencies: [codeExtension],
  register: unlessPresent('@lexical/code-indent', (editor) =>
    registerCodeIndentation(editor)
  ),
});
