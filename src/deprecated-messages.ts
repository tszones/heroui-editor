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

type OldGroup = keyof typeof oldGroups;

/** Passes on what is written under an old name. */
function eachOld(use: (old: OldGroup, current: keyof CurrentGroups) => void) {
  for (const old of Object.keys(oldGroups) as OldGroup[])
    use(old, oldGroups[old]);
}

function hint(old: OldGroup) {
  warnOld(`messages.${old}`, `messages.${oldGroups[old]}`);
}

/** Copied controls still read the old groups. `{ ...messages }` leaves them out. */
export function withOldGroups<Messages extends CurrentGroups>(
  messages: Messages
): Messages & OldMessages {
  const all = { ...messages };
  eachOld((old, current) => {
    const get = () => {
      hint(old);
      return messages[current];
    };
    Object.defineProperty(all, old, { get });
  });
  return all as Messages & OldMessages;
}

/** An old group counts when someone wrote it, also over messages they spread. */
export function currentGroups(
  given: CurrentOverride & OldMessagesOverride
): CurrentOverride {
  const { selectionToolbar, suggestions } = given;
  const groups = { selectionToolbar, suggestions };
  eachOld((old, current) => {
    if (!Object.keys(given).includes(old) || !given[old]) return;
    hint(old);
    Object.assign(groups, { [current]: given[old] });
  });
  return groups;
}
