import { $isCodeNode } from '@lexical/code';
import {
  $getNodeByKey,
  $getSelection,
  $isRangeSelection,
  type ElementNode,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
} from 'lexical';

export {
  type CodeLanguage,
  codeLanguageLabel,
  codeLanguages,
  codeLanguageValue,
} from './code-languages.ts';

/** The code block that owns the selection, if the caret sits inside one. */
function $activeCodeNode(): ElementNode | null {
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

/** Changing the language also re-tokenizes the current code block. */
export function setCodeLanguage(
  editor: LexicalEditor,
  language: string | null,
  blockKey?: NodeKey
): void {
  if (!editor.isEditable()) return;
  editor.update(
    () => {
      const node = blockKey ? $getNodeByKey(blockKey) : $activeCodeNode();
      if (node && $isCodeNode(node)) node.setLanguage(language);
    },
    { tag: 'heroui-editor:code-language' }
  );
}
