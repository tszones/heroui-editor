import { createContext, type ReactNode, useContext, useMemo } from 'react';

import { announcements } from './announce-messages.ts';
import type { BlockAlignment } from './block-format.ts';
import { blockStyles, callout, calloutIcons } from './block-style-messages.ts';
import type { BlockType, InlineFormat } from './blocks.ts';
import { commentMessages } from './comment-messages.ts';
import { composerMessages } from './composer-messages.ts';
import { diffMessages } from './diff-messages.ts';
import {
  alignments,
  blocks,
  code,
  colors,
  commands,
  find,
  floatingToolbar,
  formats,
  keys,
  link,
  moreFormats,
  outline,
  writing,
} from './editor-message-defaults.ts';
import { files, list, slash, slashHints } from './editor-message-insert.ts';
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
  floatingToolbar,
  comments: commentMessages,
  composer: composerMessages,
  diff: diffMessages,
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
  blocks: Record<BlockType, string>;
  alignments: Record<BlockAlignment, string>;
  slash: Record<string, string>;
  slashHints: Record<string, string>;
  formats: Record<InlineFormat, string>;
};

/**
 * Visible editor copy. Defaults are English so the docs site stays unchanged;
 * a host app can replace any group without forking the controls. Newer groups
 * also cover automatically inserted aria labels and dialog errors.
 */
export type EditorMessages = Omit<Labels, keyof OpenGroups> & OpenGroups;

export type EditorMessagesOverride = {
  [Group in keyof EditorMessages]?: Partial<EditorMessages[Group]>;
} & {
  /**
   * BCP 47 tag of the language. Dates, numbers, plurals and the side the
   * interface starts from follow it, unless the editor has a `locale`.
   */
  locale?: string;
};

/** A whole language. TypeScript reports every label that is missing. */
export type EditorLanguage = { locale: string } & {
  [Group in keyof Labels]: Record<keyof Labels[Group], string>;
};

export const defaultEditorMessages: EditorMessages = english;

export const EditorMessagesContext = createContext(defaultEditorMessages);

export function resolveEditorMessages(
  override?: EditorMessagesOverride
): EditorMessages {
  if (!override) return defaultEditorMessages;
  const resolved = { ...defaultEditorMessages };
  for (const group of Object.keys(english) as (keyof EditorMessages)[])
    Object.assign(resolved, {
      [group]: { ...defaultEditorMessages[group], ...override[group] },
    });
  return resolved;
}

export function EditorMessagesProvider({
  messages,
  children,
}: {
  messages?: EditorMessagesOverride;
  children: ReactNode;
}) {
  const value = useMemo(
    () => (messages ? resolveEditorMessages(messages) : defaultEditorMessages),
    [messages]
  );
  return (
    <EditorMessagesContext.Provider value={value}>
      {children}
    </EditorMessagesContext.Provider>
  );
}

export function useEditorMessages(): EditorMessages {
  return useContext(EditorMessagesContext);
}
