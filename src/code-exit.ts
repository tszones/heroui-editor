import { $isCodeNode } from '@lexical/code';
import {
  $createParagraphNode,
  $findMatchingParent,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  COMMAND_PRIORITY_NORMAL,
  KEY_ARROW_DOWN_COMMAND,
  type LexicalEditor,
  type LexicalNode,
} from 'lexical';
import { $codeHost } from './code-group-node.ts';

/** The last code block of its holder, with the caret behind all of its text. */
function $lastCode(): LexicalNode | null {
  const selection = $getSelection();
  if (!$isRangeSelection(selection) || !selection.isCollapsed()) return null;
  const { anchor } = selection;
  const node = anchor.getNode();
  const code = $findMatchingParent(node, $isCodeNode);
  if (!code) return null;
  const size = $isElementNode(node)
    ? node.getChildrenSize()
    : node.getTextContentSize();
  if (anchor.offset < size) return null;
  if (!node.is(code) && node.getNextSibling()) return null;
  const host = $codeHost(code);
  if (!host.is(code) && code.getNextSibling()) return null;
  return host.getNextSibling() ? null : host;
}

/** The down arrow leaves a code block that has nothing below it. */
export function registerCodeExit(editor: LexicalEditor): () => void {
  return editor.registerCommand(
    KEY_ARROW_DOWN_COMMAND,
    (event) => {
      if (event.shiftKey || event.altKey || event.ctrlKey || event.metaKey)
        return false;
      const code = editor.isEditable() ? $lastCode() : null;
      if (!code) return false;
      const line = $createParagraphNode();
      code.insertAfter(line);
      line.select();
      event.preventDefault();
      return true;
    },
    // Lexical's own handler looks for a next block, and finds none.
    COMMAND_PRIORITY_NORMAL
  );
}
