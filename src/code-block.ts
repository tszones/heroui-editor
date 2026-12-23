import { $isCodeNode } from '@lexical/code';
import {
  $getSelection,
  $isRangeSelection,
  type ElementNode,
  type LexicalNode,
} from 'lexical';

export {
  type CodeLanguage,
  codeLanguageLabel,
  codeLanguages,
  codeLanguageValue,
} from './code-languages.ts';

/** The code block that owns the selection, if the caret sits inside one. */
export function $activeCodeNode(): ElementNode | null {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return null;

  let node: LexicalNode | null = selection.anchor.getNode();
  while (node) {
    if ($isCodeNode(node)) return node;
    node = node.getParent();
  }
  return null;
}

/** Language of the code block that owns the selection, if any. */
export function $readCodeLanguage(): string | null {
  const node = $activeCodeNode();
  if (!node || !$isCodeNode(node)) return null;
  return node.getLanguage() ?? null;
}
