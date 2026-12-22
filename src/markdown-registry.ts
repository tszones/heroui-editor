import type { EditorState, LexicalEditor } from 'lexical';

/** Markdown in and out, with the rules an editor has blocks for. */
export interface MarkdownAccess {
  write: (state: EditorState) => string;
  /** Replaces the document. Runs in an update. */
  $read: (markdown: string) => void;
}

type LoadMarkdown = () => Promise<MarkdownAccess | null>;

const known = new WeakMap<LexicalEditor, LoadMarkdown>();

/** `Editor` and `BlockEditor` each bring the rules of their own blocks. */
export function setMarkdownAccess(
  editor: LexicalEditor,
  load: LoadMarkdown
): void {
  known.set(editor, load);
}

/**
 * Every editor starts with this file. An `import()` here would put parts of
 * what it loads in the first download, so a fallback comes from the caller.
 */
export async function markdownAccess(
  editor: LexicalEditor,
  fallback?: LoadMarkdown
): Promise<MarkdownAccess> {
  const access = await (known.get(editor) ?? fallback)?.();
  if (!access) throw new Error('[heroui-editor] Could not load Markdown.');
  return access;
}
