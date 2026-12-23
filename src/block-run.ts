import { $isLinkNode } from '@lexical/link';
import {
  $getNodeByKey,
  type BaseSelection,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';
import { copyBlocks } from './block-clipboard.ts';
import {
  convertBlocks,
  deleteBlocks,
  duplicateBlocks,
  moveBlocks,
  paintBlocks,
} from './block-edit.ts';
import { insertBlockAfter, readSelectionBelow } from './block-insert.ts';
import { LINK_REMOVED_TAG } from './link-url.ts';
import { openListNumbering } from './list-numbering-commands.ts';
import { insertTable } from './table-insert-command.ts';
import { highlightColors, textColors } from './text-style.ts';

export interface BlockActionTarget {
  /** Blocks the action applies to. */
  keys: readonly NodeKey[];
  /** Link under the pointer, for `removeLink`. */
  link?: NodeKey;
  /** Asks for an image and inserts it at the selection. */
  onImage?: (selection: BaseSelection | null) => void;
}

function removeLink(editor: LexicalEditor, key: NodeKey): void {
  editor.update(
    () => {
      const link = $getNodeByKey(key);
      if (!$isLinkNode(link)) return;
      for (const child of link.getChildren()) link.insertBefore(child);
      link.remove();
    },
    { tag: [HISTORY_PUSH_TAG, LINK_REMOVED_TAG] }
  );
}

function insertBelow(
  editor: LexicalEditor,
  { keys, onImage }: BlockActionTarget,
  type: string
): void {
  const key = keys[keys.length - 1];
  if (type === 'table')
    insertTable(editor, { selection: readSelectionBelow(editor, key) });
  else if (type === 'image') onImage?.(readSelectionBelow(editor, key));
  else insertBlockAfter(editor, key, type);
}

const colorOf = (
  options: readonly { id: string; name: string }[],
  name: string
) => options.find((option) => option.name === name)?.id ?? '';

/** Runs an action from `blockMenu` by its id. */
export function runBlockAction(
  editor: LexicalEditor,
  target: BlockActionTarget,
  id: string
): void {
  const { keys, link } = target;
  if (!editor.isEditable() || keys.length === 0) return;
  const [group, value = ''] = id.split(':');
  if (group === 'turn') convertBlocks(editor, keys, value);
  else if (group === 'text')
    paintBlocks(editor, keys, { color: colorOf(textColors, value) });
  else if (group === 'highlight')
    paintBlocks(editor, keys, {
      backgroundColor: colorOf(highlightColors, value),
    });
  else if (group === 'insert') insertBelow(editor, target, value);
  else if (id === 'duplicate') duplicateBlocks(editor, keys);
  else if (id === 'numbering') openListNumbering(editor, keys[0]);
  else if (id === 'copy') copyBlocks(editor, keys);
  else if (id === 'moveUp') moveBlocks(editor, keys, 'up');
  else if (id === 'moveDown') moveBlocks(editor, keys, 'down');
  else if (id === 'delete') deleteBlocks(editor, keys);
  else if (id === 'removeLink' && link) removeLink(editor, link);
}
