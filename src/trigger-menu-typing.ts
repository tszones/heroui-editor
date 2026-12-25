import { COMPOSITION_END_TAG, type UpdateListenerPayload } from 'lexical';
import { isRestoredText } from './editor-history.ts';
import {
  sameTriggerMatch,
  type TriggerMenuMatch,
} from './trigger-menu-match.ts';

/** Text came in by hand, not by an undo or from the clipboard. */
export const isTyping = ({
  dirtyLeaves,
  tags,
}: UpdateListenerPayload): boolean =>
  !isRestoredText(tags) &&
  (tags.has(COMPOSITION_END_TAG) || dirtyLeaves.size > 0);

/** The same trigger with more letters behind it. */
const goesOn = (
  { menu, startKey, startOffset, text }: TriggerMenuMatch,
  last: TriggerMenuMatch
): boolean =>
  menu === last.menu &&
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
    if (isWanted) return false;
    this.close(match, /^[／、；：＠]/.test(match.text));
    return true;
  }
}
