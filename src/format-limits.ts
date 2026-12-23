import { TOGGLE_LINK_COMMAND } from '@lexical/link';
import { $isListItemNode } from '@lexical/list';
import { $findMatchingParent, mergeRegister } from '@lexical/utils';
import {
  $getSelection,
  $isRangeSelection,
  COMMAND_PRIORITY_CRITICAL,
  defineExtension,
  FORMAT_ELEMENT_COMMAND,
  FORMAT_TEXT_COMMAND,
  INDENT_CONTENT_COMMAND,
  type LexicalEditor,
  type TextFormatType,
} from 'lexical';
import {
  type FormatId,
  isFormatAllowed,
  isFormatId,
  setAllowedFormats,
} from './format-access.ts';

/** Shortcuts, menus and the browser's own menu all come through commands. */
function registerCommandLimits(editor: LexicalEditor) {
  const block = (id: FormatId) => !isFormatAllowed(editor, id);
  return mergeRegister(
    editor.registerCommand(
      FORMAT_TEXT_COMMAND,
      (type: TextFormatType) => {
        if (isFormatId(type) && !block(type)) return false;
        const selection = $getSelection();
        // Text that already has it can still lose it.
        return !($isRangeSelection(selection) && selection.hasFormat(type));
      },
      COMMAND_PRIORITY_CRITICAL
    ),
    editor.registerCommand(
      FORMAT_ELEMENT_COMMAND,
      (alignment) => alignment !== '' && block('alignment'),
      COMMAND_PRIORITY_CRITICAL
    ),
    editor.registerCommand(
      INDENT_CONTENT_COMMAND,
      () => {
        const selection = $getSelection();
        return (
          block('indent') &&
          $isRangeSelection(selection) &&
          !$findMatchingParent(selection.anchor.getNode(), $isListItemNode)
        );
      },
      COMMAND_PRIORITY_CRITICAL
    ),
    editor.registerCommand(
      TOGGLE_LINK_COMMAND,
      (url) => url !== null && block('link'),
      COMMAND_PRIORITY_CRITICAL
    )
  );
}

/**
 * The list a host passes as `formats`. Controls, menus and shortcuts follow it
 * from the start; `format-limits-content.ts` looks at what is pasted.
 */
export const formatLimitsExtension = defineExtension({
  name: '@heroui-editor/format-limits',
  config: { formats: undefined as readonly FormatId[] | undefined },
  register: (editor, { formats }) => {
    setAllowedFormats(editor, formats);
    return formats ? registerCommandLimits(editor) : () => undefined;
  },
});
