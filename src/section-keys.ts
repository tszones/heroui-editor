import { $findMatchingParent } from '@lexical/utils';
import {
  $addUpdateTag,
  $getSelection,
  COMMAND_PRIORITY_NORMAL,
  HISTORY_PUSH_TAG,
  KEY_ENTER_COMMAND,
  type LexicalEditor,
  type LexicalNode,
} from 'lexical';
import { announce } from './announce.ts';
import { formatMessage } from './message-format.ts';
import { $setSectionOpen } from './section-open.ts';
import { $isSplitBlockNode, type SplitBlockNode } from './split-block.ts';

const isSection = (node: LexicalNode): node is SplitBlockNode =>
  $isSplitBlockNode(node) && node.getLayout() === 'collapsible';

/** The innermost section around the caret, or the selected one. */
function $sectionAtSelection(): SplitBlockNode | null {
  const [node] = $getSelection()?.getNodes() ?? [];
  return node ? $findMatchingParent(node, isSection) : null;
}

/**
 * Command or Control Enter opens and closes a section. Browsers leave the
 * title without keys of its own, because it is text to edit. Where these keys
 * send a message (`send-key.ts`), they still do: that one runs first.
 */
export function registerSectionKeys(editor: LexicalEditor): () => void {
  return editor.registerCommand(
    KEY_ENTER_COMMAND,
    (event) => {
      if (!event || !(event.metaKey || event.ctrlKey)) return false;
      if (event.shiftKey || event.altKey) return false;
      const section = editor.isEditable() ? $sectionAtSelection() : null;
      if (!section) return false;
      const isOpen = !section.isOpen();
      event.preventDefault();
      $addUpdateTag(HISTORY_PUSH_TAG);
      $setSectionOpen(section, isOpen);
      announce(editor, ({ announcements, blocks }) =>
        formatMessage(isOpen ? announcements.opened : announcements.closed, {
          block: blocks.collapsible,
        })
      );
      return true;
    },
    COMMAND_PRIORITY_NORMAL
  );
}
