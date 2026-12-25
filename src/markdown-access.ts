import {
  $getRoot,
  $isElementNode,
  $isTextNode,
  type EditorState,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type LexicalNode,
} from 'lexical';
import { IMPORT_TAG } from './editor-history.ts';
import { markdownAccess } from './markdown-registry.ts';

/** `Editor` and `BlockEditor` have rules. A Lexical composer may have none. */
const access = (editor: LexicalEditor) =>
  markdownAccess(editor, async () =>
    (await import('./markdown-built-in.ts')).builtInMarkdown(editor)
  );

/** Markdown of a state, also after the editor moved on. Null when offline. */
export async function writeMarkdown(
  editor: LexicalEditor,
  state: EditorState
): Promise<string | null> {
  try {
    return (await access(editor)).write(state);
  } catch {
    return null;
  }
}

/** The first line that still has to be filled in. */
function $firstBlank(node: LexicalNode): LexicalNode | undefined {
  if (!$isElementNode(node)) return undefined;
  const isBlank = node
    .getChildren()
    .every((child) => $isTextNode(child) && child.getTextContent() === '');
  if (!node.isInline() && isBlank) return node;
  for (const child of node.getChildren()) {
    const blank = $firstBlank(child);
    if (blank) return blank;
  }
}

/**
 * Replaces the document, for example with a template. The caret goes to the
 * first empty line, or to the end. One undo brings the old text back.
 */
export async function setMarkdown(
  editor: LexicalEditor,
  markdown: string
): Promise<void> {
  const { $read } = await access(editor);
  editor.update(
    () => {
      $read(markdown);
      const root = $getRoot();
      ($firstBlank(root) ?? root).selectEnd();
    },
    { discrete: true, tag: [HISTORY_PUSH_TAG, IMPORT_TAG] }
  );
  editor.focus();
}
