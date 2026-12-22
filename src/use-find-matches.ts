import { useLexicalSubscription } from '@lexical/react/useLexicalSubscription';
import type { EditorState, LexicalEditor } from 'lexical';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { setFound } from './find-command.ts';
import { showMatches } from './find-highlights.ts';
import { createFindSpeaker } from './find-speaker.ts';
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
  const [speaker] = useState(() => createFindSpeaker(editor));
  const [isChosen, setChosen] = useState(false);
  const mark = useCallback(
    (panel: HTMLElement | null) => {
      if (!panel) return;
      if (isChosen) setFound(editor, matches[index]);
      const hush = speaker.show(text, index, count);
      const clear = showMatches(
        editor,
        matches,
        index,
        panel.closest<HTMLElement>('[data-editor-panel]') ?? panel
      );
      return () => {
        setFound(editor);
        hush();
        clear?.();
      };
    },
    [count, editor, index, isChosen, matches, speaker, text]
  );
  const restart =
    <T>(set: (value: T) => void) =>
    (value: T) => {
      setOffset(0);
      setChosen(true);
      set(value);
    };
  const goTo = (next: number) => {
    if (!matches[next]) return;
    setChosen(true);
    setOffset(matches[next].start);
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
    goTo,
    move(direction: number) {
      goTo((index + count + direction) % count);
    },
    replace(value: string, all: boolean) {
      if (!count) return;
      speaker.replaced(all ? count : 1);
      const query = { text, matchCase, wholeWord };
      replaceText(editor, query, value, all ? 'all' : offset);
      setOffset(all ? 0 : matches[index].start + value.length);
    },
  };
}

export type FindMatches = ReturnType<typeof useFindMatches>;
