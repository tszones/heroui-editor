import { $createCodeNode, $isCodeNode, type CodeNode } from '@lexical/code';
import { $isListItemNode, $isListNode } from '@lexical/list';
import { $setBlocksType } from '@lexical/selection';
import {
  $createLineBreakNode,
  $isElementNode,
  type BaseSelection,
  type LexicalNode,
} from 'lexical';

/**
 * Turns the selected blocks into one code block, one line per block. Lexical's
 * own conversion makes a separate code block out of every paragraph.
 */
export function $mergeIntoCodeBlock(selection: BaseSelection): void {
  const created: CodeNode[] = [];
  $setBlocksType(
    selection,
    () => {
      const code = $createCodeNode();
      created.push(code);
      return code;
    },
    () => undefined
  );
  // Lexical converts the first and last block before the ones in between.
  const ordered = created
    .filter((code) => code.isAttached())
    .sort((left, right) => (left.isBefore(right) ? -1 : 1));
  let first: CodeNode | null = null;
  for (const code of ordered) {
    if (first && isNextTo(first, code)) {
      // Moving the text nodes keeps the selection points that sit in them.
      first.append($createLineBreakNode(), ...code.getChildren());
      code.remove(true);
    } else first = code;
  }
}

function isNextTo(first: CodeNode, code: LexicalNode): boolean {
  let previous = code.getPreviousSibling();
  // A converted list item can leave an empty list behind until normalization.
  while ($isElementNode(previous) && isEmptyShell(previous))
    previous = previous.getPreviousSibling();
  return $isCodeNode(previous) && previous.is(first);
}

function isEmptyShell(node: LexicalNode): boolean {
  return ($isListNode(node) || $isListItemNode(node)) && node.isEmpty();
}
