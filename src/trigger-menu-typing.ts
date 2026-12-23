import {
  COMPOSITION_END_TAG,
  HISTORIC_TAG,
  type LexicalEditor,
  PASTE_TAG,
  type UpdateListenerPayload,
} from 'lexical';
import {
  sameTriggerMatch,
  type TriggerMenuMatch,
} from './trigger-menu-match.ts';

/** Text came in by hand, not by an undo or from the clipboard. */
export const isTyping = ({
  dirtyLeaves,
  tags,
}: UpdateListenerPayload): boolean =>
  tags.has(COMPOSITION_END_TAG) ||
  (dirtyLeaves.size > 0 && !tags.has(HISTORIC_TAG) && !tags.has(PASTE_TAG));

const served = new WeakSet<LexicalEditor>();

/** The menus arrive after the first slash. Later sessions only take turns. */
export function isFirstSession(editor: LexicalEditor): boolean {
  if (served.has(editor)) return false;
  served.add(editor);
  return true;
}

/** The same slash with more letters behind it. */
const goesOn = (
  { menu, startKey, startOffset, text }: TriggerMenuMatch,
  last: TriggerMenuMatch
): boolean =>
  menu.kind === 'slash' &&
  startKey === last.startKey &&
  startOffset === last.startOffset &&
  text.startsWith(last.text);

/** Remembers a closed menu, so that the same text does not open it again. */
export class ClosedMenu {
  private closed: TriggerMenuMatch | null = null;
  /** Closed with a key. More letters do not bring it back. */
  private refused: TriggerMenuMatch | null = null;

  close(match: TriggerMenuMatch, withKey = false) {
    this.closed = match;
    if (withKey) this.refused = match;
  }

  forget() {
    this.closed = null;
    this.refused = null;
  }

  /** `isWanted` while somebody types, or while the menu is open. */
  staysClosed(match: TriggerMenuMatch, isWanted: boolean): boolean {
    if (this.refused && goesOn(match, this.refused)) return true;
    if (sameTriggerMatch(match, this.closed)) return true;
    this.forget();
    // A click or an arrow key into `see /code` does not ask for the menu.
    if (!match.isInText || isWanted) return false;
    this.closed = match;
    return true;
  }
}
