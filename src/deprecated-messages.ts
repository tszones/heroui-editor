/** Message groups under the names of 0.8. */
import { warnOld } from './deprecation.ts';
import type { DiffMessages } from './diff-messages.ts';
import type { selectionToolbar } from './editor-message-defaults.ts';

type ToolbarMessages = typeof selectionToolbar;

export interface OldMessages {
  /** @deprecated Use `selectionToolbar`. */
  floatingToolbar: ToolbarMessages;
  /** @deprecated Use `suggestions`. */
  diff: DiffMessages;
}

export interface OldMessagesOverride {
  /** @deprecated Use `selectionToolbar`. */
  floatingToolbar?: Partial<ToolbarMessages>;
  /** @deprecated Use `suggestions`. */
  diff?: Partial<DiffMessages>;
}

interface CurrentGroups {
  selectionToolbar: ToolbarMessages;
  suggestions: DiffMessages;
}

type CurrentOverride = {
  [Group in keyof CurrentGroups]?: Partial<CurrentGroups[Group]>;
};

const oldGroups = {
  floatingToolbar: 'selectionToolbar',
  diff: 'suggestions',
} as const;

function hint(old: keyof typeof oldGroups) {
  warnOld(`messages.${old}`, `messages.${oldGroups[old]}`);
}

/** Copied controls still read the old groups. `{ ...messages }` leaves them out. */
export function withOldGroups<Messages extends CurrentGroups>(
  messages: Messages
): Messages & OldMessages {
  const old = (name: keyof typeof oldGroups) => ({
    get() {
      hint(name);
      return messages[oldGroups[name]];
    },
  });
  return Object.defineProperties(
    { ...messages },
    { floatingToolbar: old('floatingToolbar'), diff: old('diff') }
  ) as Messages & OldMessages;
}

/** An old group counts when someone wrote it, also over messages they spread. */
export function currentGroups(
  given: CurrentOverride & OldMessagesOverride
): CurrentOverride {
  const isWritten = (name: string) =>
    Object.prototype.propertyIsEnumerable.call(given, name);
  const { selectionToolbar, suggestions } = given;
  const groups = { selectionToolbar, suggestions };
  if (isWritten('floatingToolbar') && given.floatingToolbar) {
    hint('floatingToolbar');
    groups.selectionToolbar = given.floatingToolbar;
  }
  if (isWritten('diff') && given.diff) {
    hint('diff');
    groups.suggestions = given.diff;
  }
  return groups;
}
