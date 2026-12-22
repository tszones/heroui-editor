import {
  type BaseSelection,
  COMMAND_PRIORITY_LOW,
  KEY_DOWN_COMMAND,
  type LexicalEditor,
} from 'lexical';
import { type RefObject, useCallback } from 'react';
import { getEditorControlSnapshot } from './editor-control-store.ts';
import { openLink, SHOW_LINK_FIELD_COMMAND } from './link-command.ts';
import { captureSelection } from './link-url.ts';
import { isShortcut } from './shortcuts.tsx';

/** Ctrl+K or Command K. The browser keeps the keys when nothing opens. */
export function registerLinkShortcut(editor: LexicalEditor): () => void {
  return editor.registerCommand(
    KEY_DOWN_COMMAND,
    (event) => {
      if (!isShortcut('link', event) || !editor.isEditable()) return false;
      if (getEditorControlSnapshot(editor).selection.kind !== 'text')
        return false;
      const isOpen =
        openLink(editor) ||
        editor.dispatchCommand(SHOW_LINK_FIELD_COMMAND, undefined);
      if (isOpen) event.preventDefault();
      return isOpen;
    },
    COMMAND_PRIORITY_LOW
  );
}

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
