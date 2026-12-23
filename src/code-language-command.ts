import { $isCodeNode } from '@lexical/code';
import { $getNodeByKey, type LexicalEditor, type NodeKey } from 'lexical';
import { $activeCodeNode } from './code-block.ts';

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
