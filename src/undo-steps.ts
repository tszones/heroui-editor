import type { HistoryState, HistoryStateEntry } from '@lexical/history';
import {
  CUT_TAG,
  HISTORIC_TAG,
  HISTORY_MERGE_TAG,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type NodeKey,
  PASTE_TAG,
} from 'lexical';
import { readTextChange, type TextChange } from './undo-text-change.ts';

/** Longer than choosing a word in an input method takes. */
const PAUSE = 2000;
/** Then the next comma or space ends the step too. */
const LONG = 100;
/** Letters taken back while writing on are a typo and no step of their own. */
const TYPO = 10;

const ownStep = [HISTORY_PUSH_TAG, PASTE_TAG, CUT_TAG];

/** Typing or deleting that goes on. */
interface Run {
  isInsert: boolean;
  /** The state before it, on the undo stack. */
  entry: HistoryStateEntry;
  line: NodeKey;
  caret: number;
  size: number;
  look: string;
  time: number;
  /** What was being written when the deleting began. */
  written?: Run;
}

interface Moment {
  last: HistoryStateEntry;
  top: HistoryStateEntry | undefined;
  /** When the key was pressed, or the input method began the word. */
  began: number;
  now: number;
}

const sentenceEnd = /(?:[。！？；…]|[.!?;]["'”’)\]]*\s)["'”’»)）」』】\s]*$/u;
/** Spaces, commas and closing marks belong to the sentence before them. */
const closing = /^[\s\p{Pe}\p{Pf}\p{Po}\p{Pd}]/u;

const beginsSentence = ({ text, behind }: TextChange, size: number) =>
  !closing.test(text) &&
  (sentenceEnd.test(behind) || (size >= LONG && /[\s\p{P}]$/u.test(behind)));

/** Goes back to where the step began, unless another editor came between. */
function join({ undoStack }: HistoryState, { entry }: Run): boolean {
  const at = undoStack.lastIndexOf(entry);
  if (
    at < 0 ||
    undoStack.slice(at).some((item) => item.editor !== entry.editor)
  )
    return false;
  undoStack.length = at + 1;
  return true;
}

/** What is being written when `change` goes on with it, or null. */
function writtenBefore(run: Run, change: TextChange): Run | null {
  const isTypo = run.size <= TYPO && run.size < (run.written?.size ?? 0);
  const written = run.isInsert ? run : isTypo ? run.written : undefined;
  return written?.look === change.look && !beginsSentence(change, written.size)
    ? written
    : null;
}

/**
 * Takes a change into the step before it, or begins one. `last` is the state
 * before the change, and `top` what was on the undo stack then.
 */
function nextRun(
  history: HistoryState,
  run: Run | null,
  change: TextChange,
  { last, top, began, now }: Moment
): Run | null {
  const { isInsert, line, from, to, look, text, isReplacing } = change;
  const place = { isInsert, line, caret: to, look, time: now };
  const isNext =
    run?.line === line && run.caret === from && began - run.time < PAUSE;
  const before = isNext && !isReplacing ? run : null;
  if (before && isInsert) {
    const written = writtenBefore(before, change);
    if (written && join(history, written))
      return { ...written, ...place, size: written.size + text.length };
  }
  // Only what went by Backspace can have been written just before.
  const isBack = to < from;
  if (before && !isInsert && !before.isInsert && join(history, before))
    return {
      ...before,
      ...place,
      size: before.size + text.length,
      written: isBack ? before.written : undefined,
    };
  const { undoStack } = history;
  // Lexical let it go on with the step before.
  if (undoStack.at(-1) === top) undoStack.push(last);
  const entry = undoStack.at(-1);
  const written = before?.isInsert && isBack ? before : undefined;
  return entry ? { ...place, entry, size: text.length, written } : null;
}

/**
 * Lexical starts an undo step after 300 ms, and for every word an input method
 * puts in. This makes one step of a sentence: it ends with the sentence, after
 * a pause, or when the writer does something else. It only ever drops states in
 * the middle of a sentence, or keeps one more. Register it after the history.
 */
export function registerUndoSteps(
  editor: LexicalEditor,
  readHistory: () => HistoryState | undefined,
  now: () => number = Date.now
): () => void {
  let current: HistoryStateEntry | null = null;
  let top: HistoryStateEntry | undefined;
  let run: Run | null = null;
  let composingSince: number | null = null;
  return editor.registerUpdateListener(
    ({ editorState, dirtyLeaves, dirtyElements, tags }) => {
      if (editor.isComposing()) {
        composingSince ??= now();
        return;
      }
      const history = readHistory();
      const began = composingSince ?? now();
      const isComposed = composingSince !== null;
      composingSince = null;
      const last = current;
      const next = history?.current ?? null;
      if (!history || next === last) return;
      current = next;
      if (tags.has(HISTORIC_TAG) || next?.editorState !== editorState)
        run = null;
      else if (
        last?.editor === editor &&
        !tags.has(HISTORY_MERGE_TAG) &&
        dirtyLeaves.size + dirtyElements.size > 0
      ) {
        const change = ownStep.some((tag) => tags.has(tag))
          ? null
          : readTextChange(editor, last.editorState, editorState);
        // Text from a program or a drop comes in all at once.
        const isTyped =
          change &&
          (!change.isInsert || isComposed || [...change.text].length === 1);
        if (isTyped)
          run = nextRun(history, run, change, {
            last,
            top,
            began,
            now: now(),
          });
        else if (history.undoStack.at(-1) !== top) run = null;
      }
      top = history.undoStack.at(-1);
    }
  );
}
