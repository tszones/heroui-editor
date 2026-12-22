import { createContext, type ReactNode, useContext, useMemo } from 'react';

import type { BlockAlignment } from './block-format.ts';
import type { BlockType, InlineFormat } from './blocks.ts';
import { type CommentMessages, commentMessages } from './comment-messages.ts';
import { type DiffMessages, diffMessages } from './diff-messages.ts';
import {
  alignments,
  blocks,
  code,
  colors,
  commands,
  find,
  floatingToolbar,
  formats,
  image,
  link,
  moreFormats,
  outline,
  slash,
  slashHints,
  table,
  writing,
} from './editor-message-defaults.ts';

/**
 * Visible editor copy. Defaults are English so the docs site stays unchanged;
 * a host app can replace any group without forking the controls. Newer groups
 * also cover automatically inserted aria labels and dialog errors.
 */
export interface EditorMessages {
  writing: typeof writing;
  image: typeof image;
  table: typeof table;
  find: typeof find;
  moreFormats: typeof moreFormats;
  outline: typeof outline;
  code: typeof code;
  colors: typeof colors;
  floatingToolbar: typeof floatingToolbar;
  comments: CommentMessages;
  diff: DiffMessages;
  blocks: Record<BlockType, string>;
  alignments: Record<BlockAlignment, string>;
  slash: Record<string, string>;
  slashHints: Record<string, string>;
  formats: Record<InlineFormat, string>;
  link: {
    placeholder: string;
    apply: string;
    remove: string;
    cancel: string;
    label: string;
  };
  commands: {
    undo: string;
    redo: string;
    link: string;
    divider: string;
    insertImage: string;
    findReplace: string;
    indent: string;
    outdent: string;
    formatting: string;
    insertBlock: string;
    alignment: string;
    defaultAlignment: string;
    plainText: string;
    codeLanguage: string;
    diagram: string;
    diagramError: string;
    loadError: string;
    scrollLeft: string;
    scrollRight: string;
    blockType: string;
    mixedBlocks: string;
    color: string;
    searchBlocks: string;
    moreHeadings: string;
    headings: string;
    lists: string;
    textBlocks: string;
    layoutBlocks: string;
    insertBlocks: string;
    recentBlocks: string;
  };
}

export type EditorMessagesOverride = {
  writing?: Partial<EditorMessages['writing']>;
  image?: Partial<EditorMessages['image']>;
  table?: Partial<EditorMessages['table']>;
  find?: Partial<EditorMessages['find']>;
  moreFormats?: Partial<EditorMessages['moreFormats']>;
  outline?: Partial<EditorMessages['outline']>;
  code?: Partial<EditorMessages['code']>;
  colors?: Partial<EditorMessages['colors']>;
  floatingToolbar?: Partial<EditorMessages['floatingToolbar']>;
  comments?: Partial<EditorMessages['comments']>;
  diff?: Partial<EditorMessages['diff']>;
  blocks?: Partial<EditorMessages['blocks']>;
  alignments?: Partial<EditorMessages['alignments']>;
  slash?: Record<string, string>;
  slashHints?: Record<string, string>;
  formats?: Partial<EditorMessages['formats']>;
  link?: Partial<EditorMessages['link']>;
  commands?: Partial<EditorMessages['commands']>;
};

export const defaultEditorMessages: EditorMessages = {
  writing,
  image,
  table,
  find,
  moreFormats,
  outline,
  code,
  colors,
  floatingToolbar,
  comments: commentMessages,
  diff: diffMessages,
  blocks,
  alignments,
  slash,
  slashHints,
  formats,
  link,
  commands,
};

const EditorMessagesContext = createContext(defaultEditorMessages);

export function resolveEditorMessages(
  override?: EditorMessagesOverride
): EditorMessages {
  if (!override) return defaultEditorMessages;
  return {
    blocks: { ...defaultEditorMessages.blocks, ...override.blocks } as Record<
      string,
      string
    >,
    writing: { ...writing, ...override.writing },
    image: { ...image, ...override.image },
    table: { ...table, ...override.table },
    find: { ...find, ...override.find },
    moreFormats: { ...moreFormats, ...override.moreFormats },
    outline: { ...outline, ...override.outline },
    code: { ...code, ...override.code },
    colors: { ...colors, ...override.colors },
    floatingToolbar: { ...floatingToolbar, ...override.floatingToolbar },
    comments: { ...defaultEditorMessages.comments, ...override.comments },
    diff: { ...defaultEditorMessages.diff, ...override.diff },
    alignments: { ...defaultEditorMessages.alignments, ...override.alignments },
    slash: { ...defaultEditorMessages.slash, ...override.slash },
    slashHints: {
      ...defaultEditorMessages.slashHints,
      ...override.slashHints,
    },
    formats: { ...defaultEditorMessages.formats, ...override.formats },
    link: { ...defaultEditorMessages.link, ...override.link },
    commands: { ...defaultEditorMessages.commands, ...override.commands },
  };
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
