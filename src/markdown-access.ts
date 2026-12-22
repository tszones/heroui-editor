import {
  $getRoot,
  $isElementNode,
  $isTextNode,
  type EditorState,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type LexicalNode,
} from 'lexical';

/** Markdown in and out, with the rules an editor has blocks for. */
export interface MarkdownAccess {
  write: (state: EditorState) => string;
  /** Replaces the document. Runs in an update. */
  $read: (markdown: string) => void;
}

const known = new WeakMap<LexicalEditor, () => Promise<MarkdownAccess>>();

/** An editor with a choice of blocks also has its own Markdown rules. */
export function setMarkdownAccess(
  editor: LexicalEditor,
  load: () => Promise<MarkdownAccess>
): void {
  known.set(editor, load);
}

async function loadFull(editor: LexicalEditor): Promise<MarkdownAccess> {
  const [markdown, { markdownTransformers: rules }] = await Promise.all([
    import('@lexical/markdown'),
    import('./markdown-transformers.ts'),
  ]);
  return {
    write: (state) =>
      state.read(() => markdown.$convertToMarkdownString(rules), { editor }),
    $read: (text) => markdown.$convertFromMarkdownString(text, rules),
  };
}

const access = (editor: LexicalEditor) =>
  (known.get(editor) ?? (() => loadFull(editor)))();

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
    { discrete: true, tag: HISTORY_PUSH_TAG }
  );
  editor.focus();
}
