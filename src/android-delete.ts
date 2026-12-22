import {
  $getAdjacentNode,
  $getSelection,
  $isDecoratorNode,
  $isRangeSelection,
  $setCompositionKey,
  BEFORE_INPUT_COMMAND,
  COMMAND_PRIORITY_LOW,
  type LexicalEditor,
} from 'lexical';
import { isAndroidDesktopSite } from './platform.ts';

/**
 * Chrome on Android deletes text even when the page cancels it, so Lexical
 * leaves the deletion to the browser there. In "Desktop site" mode, which is
 * the default on tablets, Chrome calls itself a computer and Lexical deletes as
 * well: every backspace takes two characters. This is Lexical's own rule for
 * Android, for the case it does not recognise (Lexical issue 10036).
 */
export function registerAndroidDelete(editor: LexicalEditor): () => void {
  if (!isAndroidDesktopSite()) return () => {};
  return editor.registerCommand(
    BEFORE_INPUT_COMMAND,
    (event) => {
      if (event.inputType !== 'deleteContentBackward') return false;
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) return false;
      const { anchor, focus } = selection;
      const node = anchor.getNode();
      const wholeText =
        anchor.offset === 0 && focus.offset === node.getTextContentSize();
      if (anchor.key !== focus.key || wholeText || !node.canInsertTextAfter())
        return false;
      if (
        selection.isCollapsed() &&
        $isDecoratorNode($getAdjacentNode(anchor, true))
      )
        return false;
      if (editor.isComposing()) $setCompositionKey(null);
      return true;
    },
    COMMAND_PRIORITY_LOW
  );
}
