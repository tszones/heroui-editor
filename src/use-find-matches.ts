import { useLexicalSubscription } from '@lexical/react/useLexicalSubscription';
import type { EditorState, LexicalEditor } from 'lexical';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';

import { showMatches } from './find-highlights.ts';
import { $findText, matchIndex, replaceText } from './find-text.ts';

/** Typing in a long document must not wait for the search. */
const PAUSE = 150;

function documentChanges(editor: LexicalEditor) {
  return {
    initialValueFn: () => editor.getEditorState(),
    subscribe: (notify: (value: EditorState) => void) => {
      let timer = 0;
      const unregister = editor.registerUpdateListener(
        ({ editorState, dirtyElements, dirtyLeaves }) => {
          if (!dirtyElements.size && !dirtyLeaves.size) return;
          window.clearTimeout(timer);
          const isTyping = editor.getRootElement() === document.activeElement;
          if (isTyping)
            timer = window.setTimeout(() => notify(editorState), PAUSE);
          else notify(editorState);
        }
      );
      return () => {
        unregister();
        window.clearTimeout(timer);
      };
    },
  };
}

export function useFindMatches(editor: LexicalEditor, initialText: string) {
  const [text, setText] = useState(initialText);
  const [matchCase, setCase] = useState(false);
  const [wholeWord, setWord] = useState(false);
  const [offset, setOffset] = useState(0);
  const state = useDeferredValue(useLexicalSubscription(documentChanges));
  const matches = useMemo(
    () => state.read(() => $findText({ text, matchCase, wholeWord })),
    [state, text, matchCase, wholeWord]
  );
  const count = matches.length;
  const index = matchIndex(matches, offset);
  const mark = useCallback(
    (panel: HTMLElement | null) => {
      if (panel)
        return showMatches(
          editor,
          matches,
          index,
          panel.closest<HTMLElement>('[data-editor-panel]') ?? panel
        );
    },
    [editor, index, matches]
  );
  const restart =
    <T>(set: (value: T) => void) =>
    (value: T) => {
      setOffset(0);
      set(value);
    };
  return {
    state,
    matches,
    text,
    matchCase,
    wholeWord,
    index,
    count,
    mark,
    search: restart(setText),
    toggle: restart(setCase),
    toggleWord: restart(setWord),
    goTo(next: number) {
      if (matches[next]) setOffset(matches[next].start);
    },
    move(direction: number) {
      if (count) setOffset(matches[(index + count + direction) % count].start);
    },
    replace(value: string, all: boolean) {
      if (!count) return;
      const query = { text, matchCase, wholeWord };
      replaceText(editor, query, value, all ? 'all' : offset);
      setOffset(all ? 0 : matches[index].start + value.length);
    },
  };
}

export type FindMatches = ReturnType<typeof useFindMatches>;
