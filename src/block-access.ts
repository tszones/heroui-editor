import type { LexicalEditor } from 'lexical';

/** Every block a menu can offer, by the id used in `blocks` and slash menus. */
export const blockIds = [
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
  'footnote',
  'emoji',
  'equation',
  'embed',
  'ruby',
  'poll',
  'review',
  'dictation',
] as const;

export type BlockId = (typeof blockIds)[number];

const access = new WeakMap<LexicalEditor, ReadonlySet<string>>();

/** Undefined lifts the limit. A paragraph is always available. */
export function setAllowedBlocks(
  editor: LexicalEditor,
  blocks: readonly BlockId[] | undefined
): void {
  if (!blocks) {
    access.delete(editor);
    return;
  }
  const known: readonly string[] = blockIds;
  const unknown = blocks.filter((id) => !known.includes(id));
  if (unknown.length > 0)
    console.error(
      `[heroui-editor] \`blocks\` has unknown ids: ${unknown.join(', ')}. Use any of: ${blockIds.join(', ')}.`
    );
  access.set(editor, new Set<string>(['paragraph', ...blocks]));
}

/** What the host passes in `extensions` needs no second mention in `blocks`. */
export function isBlockAllowed(editor: LexicalEditor, id: string): boolean {
  const isOwn = !(blockIds as readonly string[]).includes(id);
  return isOwn || (access.get(editor)?.has(id) ?? true);
}

/** False while every block is allowed, as without `blocks`. */
export const hasBlockLimits = (editor: LexicalEditor): boolean =>
  access.has(editor);
