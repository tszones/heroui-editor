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

/** Language values written to `CodeNode.setLanguage`. Plain text keeps `null`. */
export const codeLanguages = [
  { value: null, label: 'Plain text' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'jsx', label: 'JSX' },
  { value: 'tsx', label: 'TSX' },
  { value: 'json', label: 'JSON' },
  { value: 'bash', label: 'Shell' },
  { value: 'css', label: 'CSS' },
  { value: 'html', label: 'HTML' },
  { value: 'markdown', label: 'Markdown' },
  { value: 'mermaid', label: 'Mermaid' },
  { value: 'python', label: 'Python' },
  { value: 'go', label: 'Go' },
  { value: 'rust', label: 'Rust' },
  { value: 'sql', label: 'SQL' },
  { value: 'yaml', label: 'YAML' },
] as const;

export type CodeLanguage = (typeof codeLanguages)[number]['value'];

export function codeLanguageLabel(language: string | null): string {
  if (!language) return 'Plain text';
  const aliases = new Map([
    ['js', 'javascript'],
    ['ts', 'typescript'],
    ['sh', 'bash'],
    ['shell', 'bash'],
    ['py', 'python'],
    ['yml', 'yaml'],
    ['md', 'markdown'],
  ]);
  const name = aliases.get(language) ?? language;
  return codeLanguages.find((entry) => entry.value === name)?.label ?? language;
}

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
