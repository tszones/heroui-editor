import { mergeRegister } from '@lexical/utils';
import type { LexicalEditor, NodeKey } from 'lexical';
import { registerAutoLink } from './auto-link.ts';
import { registerItemKeys } from './block-item-keys.ts';
import { registerBlockLimits } from './block-limits-rules.ts';
import { registerCheckListShortcut } from './check-list-shortcut.ts';
import { registerFormatShortcuts } from './format-shortcuts.ts';
import { SplitBlockNode } from './split-block.ts';
import { registerLaneKeys } from './split-block-keys.ts';
import { registerTableArrows } from './table-arrows.ts';

/**
 * Keys and what follows typed text. Nobody needs them before the first key, so
 * they arrive with the rest of the writing part.
 */
export function registerWritingKeys(
  editor: LexicalEditor,
  added: ReadonlySet<NodeKey>
): () => void {
  return mergeRegister(
    registerBlockLimits(editor, added),
    registerAutoLink(editor),
    registerFormatShortcuts(editor),
    registerCheckListShortcut(editor),
    registerTableArrows(editor),
    registerItemKeys(editor),
    editor.hasNodes([SplitBlockNode]) ? registerLaneKeys(editor) : () => {}
  );
}
