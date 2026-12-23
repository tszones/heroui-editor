import type { LexicalEditor } from 'lexical';
import { type FocusEvent, type KeyboardEvent, useCallback } from 'react';
import { readWriting, withWriting } from './writing-on-demand.tsx';

/** `useToolbarKeys` for the built-in toolbar, which is there before its keys. */
export function useToolbarKeysOnDemand(editor: LexicalEditor) {
  const ref = useCallback(
    (container: HTMLDivElement | null) =>
      container
        ? withWriting((part) => part.registerToolbarShortcut(editor, container))
        : undefined,
    [editor]
  );
  return {
    ref,
    onFocusCapture: (event: FocusEvent<HTMLElement>) =>
      readWriting()?.onToolbarFocus(event),
    onKeyDownCapture: (event: KeyboardEvent<HTMLElement>) =>
      readWriting()?.onToolbarKeyDown(event, editor),
  };
}
