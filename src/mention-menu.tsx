import { $createTextNode, $getSelection, $isRangeSelection } from 'lexical';
import type { ReactNode } from 'react';
import { useEditorMessages } from './editor-messages.tsx';
import {
  SuggestionSession,
  type TriggerMenuSearch,
  type TriggerMenuState,
} from './suggestion-session.tsx';
import { $acceptSuggestion } from './suggestions.ts';

/** A person, page or anything else that text can mention. */
export interface MentionTarget {
  /** Kept in the document next to the visible name. */
  id: string;
  name: string;
  /** Second line, for example a role. */
  detail?: string;
  /** Picture address. */
  image?: string;
  /** Kind, for menus that sort by it. */
  group?: string;
}

export type MentionSearch = TriggerMenuSearch<MentionTarget>;
export type MentionMenuState = TriggerMenuState<MentionTarget>;

function $insertMention({ id, name }: MentionTarget) {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return;
  const node = $createTextNode(`@${name}`)
    .setFormat(selection.format)
    .setStyle(selection.style);
  selection.insertNodes([node]);
  $acceptSuggestion(node, { label: name, text: `@${name}`, mentionId: id });
}

const nameOf = ({ name }: MentionTarget) => name;

/** Opens while somebody types `@` and a name. Place it inside `Editor`. */
export function MentionMenu({
  search,
  children,
}: {
  search: MentionSearch;
  children: (menu: MentionMenuState) => ReactNode;
}) {
  const { mentions } = useEditorMessages();
  return (
    <SuggestionSession
      trigger="@"
      search={search}
      titleOf={nameOf}
      $insert={$insertMention}
      ariaLabel={mentions.label}
    >
      {children}
    </SuggestionSession>
  );
}
