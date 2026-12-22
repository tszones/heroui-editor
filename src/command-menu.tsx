import { $getSelection, $isRangeSelection } from 'lexical';
import type { ReactNode } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import {
  SuggestionSession,
  type TriggerMenuState,
} from './suggestion-session.tsx';

export interface CommandMenuItem {
  id: string;
  /** What people type after the slash. */
  name: string;
  /** What it does, in small print beside the name. */
  detail?: string;
  /** Put in the text when the command is chosen. */
  text?: string;
  /** Runs when the command is chosen. */
  onSelect?: () => void;
}

export type CommandMenuState = TriggerMenuState<CommandMenuItem>;

function find(commands: readonly CommandMenuItem[], query: string) {
  const typed = query.toLowerCase();
  const starts = ({ name }: CommandMenuItem) =>
    name.toLowerCase().startsWith(typed);
  const mentions = ({ id, name, detail = '' }: CommandMenuItem) =>
    `${name} ${id} ${detail}`.toLowerCase().includes(typed);
  return [
    ...commands.filter(starts),
    ...commands.filter((command) => !starts(command) && mentions(command)),
  ];
}

function $run({ text, onSelect }: CommandMenuItem) {
  const selection = $getSelection();
  if (text && $isRangeSelection(selection)) selection.insertText(text);
  // The update may not finish if the host changes the editor inside it.
  if (onSelect) queueMicrotask(onSelect);
}

const nameOf = ({ name }: CommandMenuItem) => name;

/** Opens for `/` at the start of a line. Place it inside the editor. */
export function CommandMenu({
  commands,
  children,
}: {
  commands: readonly CommandMenuItem[];
  children: (menu: CommandMenuState) => ReactNode;
}) {
  const { composer } = useEditorMessages();
  return (
    <SuggestionSession
      startOfLine
      trigger="/"
      search={(query) => find(commands, query)}
      titleOf={nameOf}
      $insert={$run}
      ariaLabel={composer.commands}
    >
      {children}
    </SuggestionSession>
  );
}
