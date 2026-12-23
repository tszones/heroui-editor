import {
  type CurrentGroups,
  eachOld,
  hint,
  type OldMessages,
} from './deprecated-messages.ts';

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
