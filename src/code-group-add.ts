import { $createCodeNode, type CodeNode } from '@lexical/code';
import { $codeParts, type CodeGroupNode } from './code-group-node.ts';

/** Adds an empty code block to a group and returns it. */
export function $addCodePart(group: CodeGroupNode, after?: CodeNode): CodeNode {
  const last = after ?? $codeParts(group).at(-1);
  const part = $createCodeNode(last?.getLanguage());
  if (last) last.insertAfter(part);
  else group.append(part);
  return part;
}
