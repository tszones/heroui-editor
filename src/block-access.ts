import type { LexicalEditor } from 'lexical';

/** Every block a menu can offer, by the id used in `blocks` and slash menus. */
export const editorBlocks = [
  'paragraph',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'bullet',
  'number',
  'check',
  'quote',
  'pullQuote',
  'code',
  'callout',
  'table',
  'image',
  'video',
  'file',
  'divider',
  'split',
  'columns',
  /** Columns made by dropping a block beside another. */
  'sideBySide',
  'card',
  'collapsible',
  'date',
  'emoji',
  'equation',
  'embed',
  'ruby',
  'poll',
  'review',
  'dictation',
] as const;

export type EditorBlock = (typeof editorBlocks)[number];

const access = new WeakMap<LexicalEditor, ReadonlySet<string>>();

/** Undefined lifts the limit. A paragraph is always available. */
export function setAllowedBlocks(
  editor: LexicalEditor,
  blocks: readonly EditorBlock[] | undefined
): void {
  if (!blocks) {
    access.delete(editor);
    return;
  }
  const known: readonly string[] = editorBlocks;
  const unknown = blocks.filter((id) => !known.includes(id));
  if (unknown.length > 0)
    console.error(
      `heroui-editor: blocks has unknown ids: ${unknown.join(', ')}. Use any of: ${editorBlocks.join(', ')}.`
    );
  access.set(editor, new Set<string>(['paragraph', ...blocks]));
}

/** What the host passes in `extensions` needs no second mention in `blocks`. */
export function isBlockAllowed(editor: LexicalEditor, id: string): boolean {
  const isOwn = !(editorBlocks as readonly string[]).includes(id);
  return isOwn || (access.get(editor)?.has(id) ?? true);
}
