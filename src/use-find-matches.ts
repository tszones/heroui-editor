import { useLexicalSubscription } from '@lexical/react/useLexicalSubscription';
import type { EditorState, LexicalEditor } from 'lexical';
import { useCallback, useMemo, useState } from 'react';

import { showMatches } from './find-highlights.ts';
import { $findText, matchIndex, replaceText } from './find-text.ts';

function documentChanges(editor: LexicalEditor) {
  return {
    initialValueFn: () => editor.getEditorState(),
    subscribe: (notify: (value: EditorState) => void) =>
      editor.registerUpdateListener(
        ({ editorState, dirtyElements, dirtyLeaves }) => {
          if (dirtyElements.size || dirtyLeaves.size) notify(editorState);
        }
      ),
  };
}

export function useFindMatches(editor: LexicalEditor, initialText: string) {
  const [text, setText] = useState(initialText);
  const [matchCase, setCase] = useState(false);
  const [offset, setOffset] = useState(0);
  const state = useLexicalSubscription(documentChanges);
  const matches = useMemo(
    () => state.read(() => $findText({ text, matchCase })),
    [state, text, matchCase]
  );
  const count = matches.length;
  const index = matchIndex(matches, offset);
  const mark = useCallback(
    (panel: HTMLDivElement | null) => {
      if (panel) return showMatches(editor, matches, index, panel);
    },
    [editor, index, matches]
  );
  return {
    text,
    matchCase,
    index,
    count,
    mark,
    search(next: string) {
      setOffset(0);
      setText(next);
    },
    toggle(next: boolean) {
      setOffset(0);
      setCase(next);
    },
    move(direction: number) {
      if (count) setOffset(matches[(index + count + direction) % count].start);
    },
    replace(value: string, all: boolean) {
      if (!count) return;
      replaceText(editor, { text, matchCase }, value, all ? 'all' : offset);
      setOffset(all ? 0 : matches[index].start + value.length);
    },
  };
}

export type FindMatches = ReturnType<typeof useFindMatches>;
