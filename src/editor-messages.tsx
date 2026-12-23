import { useContext } from 'react';
import { announcements } from './announce-messages.ts';
import type { BlockAlignment } from './block-format.ts';
import { blockStyles, callout, calloutIcons } from './block-style-messages.ts';
import type { InlineFormat } from './blocks.ts';
import { commentMessages } from './comment-messages.ts';
import { composerMessages } from './composer-messages.ts';
import { withOldGroups } from './deprecated-groups.ts';
import type {
  OldMessages,
  OldMessagesOverride,
} from './deprecated-messages.ts';
import { diffMessages } from './diff-messages.ts';
import {
  alignments,
  blocks,
  code,
  colors,
  commands,
  find,
  formats,
  keys,
  link,
  moreFormats,
  outline,
  selectionToolbar,
  writing,
} from './editor-message-defaults.ts';
import { files, list, slash, slashHints } from './editor-message-insert.ts';
import { EditorMessagesContext, messagesFrom } from './first-messages.tsx';
import { image } from './image-messages.ts';
import { panelMessages } from './panel-messages.ts';
import { table } from './table-messages.ts';

/** Every label in English. A language file has the same groups and keys. */
const english = {
  announcements,
  writing,
  image,
  files,
  list,
  table,
  find,
  moreFormats,
  outline,
  code,
  colors,
  selectionToolbar,
  comments: commentMessages,
  suggestions: diffMessages,
  composer: composerMessages,
  blocks,
  blockStyles,
  callout,
  calloutIcons,
  alignments,
  slash,
  slashHints,
  formats,
  link,
  commands,
  keys,
  ...panelMessages,
};

type Labels = typeof english;
type OpenGroups = {
  blocks: Record<string, string>;
  alignments: Record<BlockAlignment, string>;
  slash: Record<string, string>;
  slashHints: Record<string, string>;
  formats: Record<InlineFormat, string>;
};

/** Every group under its current name. */
export type CurrentMessages = Omit<Labels, keyof OpenGroups> & OpenGroups;

/**
 * Visible editor copy. Defaults are English so the docs site stays unchanged;
 * a host app can replace any group without forking the controls. Newer groups
 * also cover automatically inserted aria labels and dialog errors.
 */
export type EditorMessages = CurrentMessages &
  OldMessages & {
    /** The language of the texts. Not set for the English ones. */
    locale?: string;
  };

export type EditorMessagesOverride = {
  [Group in keyof CurrentMessages]?: Partial<CurrentMessages[Group]>;
} & OldMessagesOverride & {
    /**
     * BCP 47 tag of the language. Dates, numbers, plurals and the side the
     * interface starts from follow it, unless the editor has a `locale`.
     */
    locale?: string;
  };

/** A whole language. TypeScript reports every label that is missing. */
export type EditorLanguage = { locale: string } & {
  [Group in Exclude<keyof Labels, 'emojiNames'>]: Record<
    keyof Labels[Group],
    string
  >;
} & Pick<EditorMessagesOverride, 'emojiNames'>;

export const defaultEditorMessages: CurrentMessages = english;

/** For code that is not a component, such as an announcement. */
export const readEditorMessages = messagesFrom(
  defaultEditorMessages,
  withOldGroups
);

export const resolveEditorMessages = (
  override?: EditorMessagesOverride
): EditorMessages => {
  const messages = readEditorMessages({ override });
  return override?.locale ? { ...messages, locale: override.locale } : messages;
};

export { EditorMessagesProvider } from './first-messages.tsx';

export function useEditorMessages(): EditorMessages {
  return readEditorMessages(useContext(EditorMessagesContext));
}
