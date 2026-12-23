import {
  type BaseSelection,
  COMMAND_PRIORITY_LOW,
  type LexicalEditor,
} from 'lexical';
import { type RefObject, useCallback } from 'react';
import { SHOW_LINK_FIELD_COMMAND } from './link-command.ts';
import { captureSelection } from './link-url.ts';

/** Lets the link shortcut open the field of a toolbar. Goes on its frame. */
export function useLinkField(
  editor: LexicalEditor,
  selection: RefObject<BaseSelection | null>,
  setOpen: (isOpen: boolean) => void
) {
  return useCallback(
    (frame: HTMLElement | null) => {
      if (!frame) return;
      return editor.registerCommand(
        SHOW_LINK_FIELD_COMMAND,
        () => {
          if (!frame.getClientRects().length) return false;
          selection.current = captureSelection(editor);
          setOpen(true);
          // It may be open already.
          frame
            .querySelector<HTMLElement>('[data-editor-link-field] input')
            ?.focus();
          return true;
        },
        COMMAND_PRIORITY_LOW
      );
    },
    [editor, selection, setOpen]
  );
}
