import { useLexicalSubscription } from '@lexical/react/useLexicalSubscription';
import type { EditorState, LexicalEditor } from 'lexical';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { setFound } from './find-command.ts';
import { readSearchStart, showMatches } from './find-highlights.ts';
import { createFindSpeaker } from './find-speaker.ts';
import {
  $findText,
  $selectMatch,
  matchIndex,
  replaceText,
} from './find-text.ts';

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

interface Found {
  matches: ReturnType<typeof $findText>;
  index: number;
  text: string;
  /** Closing the panel selects the match only after a search or a step. */
  isChosen: boolean;
}

/** Shows the matches in the text and says how many there are. */
function useMatchMarks(
  editor: LexicalEditor,
  { matches, index, text, isChosen }: Found
) {
  const [speaker] = useState(() => createFindSpeaker(editor));
  const mark = useCallback(
    (panel: HTMLElement | null) => {
      if (!panel) return;
      const match = matches[index];
      if (isChosen && match) setFound(editor, () => $selectMatch(match));
      const hush = speaker.show(text, index, matches.length);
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
    [editor, index, isChosen, matches, speaker, text]
  );
  return { speaker, mark };
}

export function useFindMatches(
  editor: LexicalEditor,
  initialText: string,
  /** Changes when the find shortcut is pressed again. */
  focus = 0
) {
  const [text, setText] = useState(initialText);
  const [matchCase, setCase] = useState(false);
  const [wholeWord, setWord] = useState(false);
  const [start, setStart] = useState(() => ({
    focus,
    offset: readSearchStart(editor, initialText !== ''),
  }));
  const [offset, setOffset] = useState(start.offset);
  if (start.focus !== focus) {
    const next = readSearchStart(editor, false);
    setStart({ focus, offset: next });
    setOffset(next);
  }
  const state = useDeferredValue(useLexicalSubscription(documentChanges));
  const matches = useMemo(
    () => state.read(() => $findText({ text, matchCase, wholeWord })),
    [state, text, matchCase, wholeWord]
  );
  const count = matches.length;
  const index = matchIndex(matches, offset);
  const [isChosen, setChosen] = useState(false);
  const found = { matches, index, text, isChosen };
  const { speaker, mark } = useMatchMarks(editor, found);
  const restart =
    <T>(set: (value: T) => void) =>
    (value: T) => {
      setOffset(start.offset);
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
    search(value: string) {
      // A new search starts where one is now, a longer word where it began.
      const offset = text ? start.offset : readSearchStart(editor, false);
      setStart({ focus, offset });
      setOffset(offset);
      setChosen(true);
      setText(value);
    },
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
      // After all of them the reader stays: the first can be pages away.
      if (!all) setOffset(matches[index].start + value.length);
    },
  };
}

export type FindMatches = ReturnType<typeof useFindMatches>;
