import {
  $createRangeSelection,
  $getNodeByKey,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  $isTextNode,
  $setSelection,
  type BaseSelection,
  type EditorState,
  type LexicalEditor,
  type LexicalNode,
  PASTE_COMMAND,
  type PointType,
  SKIP_DOM_SELECTION_TAG,
} from 'lexical';
import type { Held } from './held-paste.ts';
import { $follow, $letterPlace, $lineOf, $pointAt } from './letter-place.ts';

interface Placed {
  paste: ClipboardEvent;
  /** Where it goes, however far the caret has moved on since. */
  at: BaseSelection | null;
  /** What was selected there. */
  text: string;
  isEnd: boolean;
}

const isThere = (selection: BaseSelection | null) =>
  $isRangeSelection(selection) &&
  [selection.anchor, selection.focus].every(({ key }) => $getNodeByKey(key));

const pointsOf = (selection: BaseSelection | null): PointType[] =>
  $isRangeSelection(selection) ? [selection.anchor, selection.focus] : [];

/**
 * Where it goes now. The place is followed letter by letter through every
 * document there was since. Only for use inside an update.
 */
function $place({ paste, at, from }: Held, states: EditorState[]): Placed {
  const ends = pointsOf(at);
  if (at?.isBackward()) ends.reverse();
  const [text, start, end] = from.read(
    () => [at?.getTextContent() ?? '', ...ends.map($letterPlace)] as const
  );
  const isEnd = Boolean(end?.isEnd);
  if (!start || !end) return { paste, at, text, isEnd };
  const since = states.slice(states.indexOf(from));
  const follow = (before: EditorState) => {
    $follow(start, before);
    $follow(end, before);
  };
  since.slice(1).forEach((state, index) => {
    state.read(() => follow(since[index]));
  });
  follow(since[since.length - 1]);
  const [first, last] = [$pointAt(start), $pointAt(end)];
  if (!first || !last) return { paste, at, text, isEnd };
  const place = $createRangeSelection();
  place.anchor.set(...first);
  place.focus.set(...last);
  return { paste, at: place, text, isEnd };
}

/**
 * Selects the place, and keeps the points behind it on their letters. Returns
 * the text that follows it on the same line.
 */
function $goTo({ at, text }: Placed, later: PointType[]): LexicalNode | null {
  if (!$isRangeSelection(at)) return null;
  // Something was written over what was selected: the paste goes before it.
  if (at.getTextContent() !== text) at.focus = at.anchor;
  const { key, offset } = at.focus;
  const node = $getNodeByKey(key);
  let rest =
    ($isElementNode(node)
      ? node.getChildAtIndex(offset)
      : node?.getNextSibling()) ?? null;
  if ($isTextNode(node) && offset < node.getTextContentSize()) {
    rest = node;
    if (offset > 0) {
      const [, behind] = node.splitText(offset);
      rest = behind;
      for (const point of later)
        if (point.key === key && point.offset > offset)
          point.set(behind.getKey(), point.offset - offset, 'text');
    }
  }
  $setSelection(at.clone());
  return rest;
}

/** What was written right after the paste goes on in what was pasted. */
function $joinRest(rest: LexicalNode | null) {
  const selection = $getSelection();
  if (!rest?.isAttached() || !$isRangeSelection(selection)) return;
  const from = $lineOf(rest);
  const to = $lineOf(selection.focus.getNode());
  if (!from || !to || from.is(to)) return;
  to.append(...from.getChildren());
  from.remove();
}

/** Puts in what was held, in order, and returns the caret to where it is now. */
export function release(
  editor: LexicalEditor,
  pastes: readonly Held[],
  states: EditorState[]
): void {
  let held: Placed[] = [];
  const root = editor.getRootElement();
  const isInside = root?.contains(root.ownerDocument.activeElement);
  const $next = (now: BaseSelection | null) => {
    const one = held.shift();
    if (!one) return $setSelection(now);
    const found = isThere(one.at);
    // Whoever still writes there goes on after what was pasted.
    const stays = found && !(now && one.at?.is(now));
    const same = held.filter(({ at }) => at?.is(one.at));
    const later = [now, ...held.map(({ at }) => at)].flatMap(pointsOf);
    if (now) $setSelection(now.clone());
    const rest = found ? $goTo(one, later) : null;
    editor.dispatchCommand(PASTE_COMMAND, one.paste);
    // After what the paste itself has queued.
    editor.update(() => {
      const end = $getSelection()?.clone() ?? null;
      for (const other of same) other.at = end?.clone() ?? null;
      if (one.isEnd) $joinRest(rest);
      $next(stays && (now === null || isThere(now)) ? now : end);
    });
  };
  editor.update(
    () => {
      held = pastes.map((paste) => $place(paste, states));
      $next($getSelection()?.clone() ?? null);
    },
    { tag: isInside ? undefined : SKIP_DOM_SELECTION_TAG }
  );
}
