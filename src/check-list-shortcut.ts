import { $isListItemNode, $isListNode } from '@lexical/list';
import { $findMatchingParent } from '@lexical/utils';
import {
  $getSelection,
  $isRangeSelection,
  COMMAND_PRIORITY_LOW,
  KEY_SPACE_COMMAND,
  type LexicalEditor,
} from 'lexical';
import { isBlockAllowed } from './block-access.ts';
import { isComposingKey } from './ime.ts';

const bracketPattern = /^\[(\s|x)?\]$/;

/**
 * Typing `- [ ] ` reaches the editor one space at a time: `- ` already turned the
 * line into a bullet list, so the Markdown transformer never sees `- [ ]`. This
 * finishes the job on the next space, the way people expect the shortcut to work.
 */
export function registerCheckListShortcut(editor: LexicalEditor): () => void {
  return editor.registerCommand(
    KEY_SPACE_COMMAND,
    (event) => {
      if (
        editor.isComposing() ||
        isComposingKey(event) ||
        !isBlockAllowed(editor, 'check')
      )
        return false;
      const selection = $getSelection();
      if (!$isRangeSelection(selection) || !selection.isCollapsed()) {
        return false;
      }

      const item = $findMatchingParent(
        selection.anchor.getNode(),
        $isListItemNode
      );
      if (!item) return false;

      const list = item.getParent();
      if (!$isListNode(list) || list.getListType() !== 'bullet') return false;

      const match = bracketPattern.exec(item.getTextContent());
      if (!match || item.getChildrenSize() !== 1) return false;

      event.preventDefault();
      list.setListType('check');
      item.setChecked(match[1] === 'x');
      item.clear();
      item.selectStart();
      return true;
    },
    COMMAND_PRIORITY_LOW
  );
}
