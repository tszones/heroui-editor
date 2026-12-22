import type { LexicalEditor } from 'lexical';
import { isBlockAllowed } from './block-access.ts';
import { extendedBlocks, textBlocks } from './built-in/index.ts';

const nodesById = new Map(
  [...textBlocks, ...extendedBlocks].map(({ type, nodes }) => [type, nodes])
);

/** Match menus and commands to the nodes and blocks allowed by the host. */
export function supportsBlock(editor: LexicalEditor, id: string): boolean {
  const nodes = nodesById.get(id);
  return isBlockAllowed(editor, id) && (!nodes || editor.hasNodes([...nodes]));
}
