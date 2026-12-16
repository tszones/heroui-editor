import { createContext, type ReactNode, useContext, useMemo } from 'react';

import type { BlockAlignment } from './block-format.ts';
import type { BlockType, InlineFormat } from './blocks.ts';

const writing = {
  fontFamily: 'Font family',
  fontSize: 'Font size',
  textColor: 'Text color',
  highlightColor: 'Highlight color',
  insert: 'Insert',
  edit: 'Edit',
  ruby: 'Ruby annotation',
  baseText: 'Base text',
  reading: 'Reading',
  removeReading: 'Remove reading',
  review: 'Review',
  reviewText: 'Review text',
  rating: 'Rating',
  poll: 'Poll',
  question: 'Question',
  choices: 'Choices, one per line',
  choiceHelp: 'Use 2 to 12 different choices.',
  date: 'Date and time',
  dictation: 'Dictation',
  speechPrivacy:
    'Your browser may send audio to its speech recognition service. Start only if you agree.',
  speechUnavailable: 'Speech recognition is unavailable in this browser.',
  speechError:
    'Could not transcribe audio. Check microphone access and try again.',
  startListening: 'Start dictation',
  stopListening: 'Stop dictation',
  transcript: 'Transcript',
  word: 'word',
  words: 'words',
  character: 'character',
  characters: 'characters',
  includeTime: 'Include time',
  emoji: 'Emoji',
  searchEmoji: 'Search emoji',
  noResults: 'No results',
  suggestions: 'Suggestions',
  equation: 'Equation',
  inline: 'Inline equation',
  embed: 'Embed',
  embedUrl: 'YouTube, Figma or X URL',
  invalidEmbed: 'Enter a supported public link.',
  load: 'Load preview',
  remove: 'Remove',
  blockActions: 'Block actions',
  insertBelow: 'Insert below',
  duplicateBlock: 'Duplicate block',
  deleteBlock: 'Delete block',
  removeLink: 'Remove link',
  overLimit: 'Over the limit',
};

/**
 * Visible editor copy. Defaults are English so the docs site stays unchanged;
 * a host app can replace any group without forking the controls.
 */
export interface EditorMessages {
  writing: typeof writing;
  blocks: Record<BlockType, string>;
  alignments: Record<BlockAlignment, string>;
  slash: Record<string, string>;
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
  };
}

export type EditorMessagesOverride = {
  writing?: Partial<EditorMessages['writing']>;
  blocks?: Partial<EditorMessages['blocks']>;
  alignments?: Partial<EditorMessages['alignments']>;
  slash?: Record<string, string>;
  formats?: Partial<EditorMessages['formats']>;
  link?: Partial<EditorMessages['link']>;
  commands?: Partial<EditorMessages['commands']>;
};

export const defaultEditorMessages: EditorMessages = {
  writing,
  blocks: {
    paragraph: 'Text',
    h1: 'Heading 1',
    h2: 'Heading 2',
    h3: 'Heading 3',
    bullet: 'Bulleted list',
    number: 'Numbered list',
    check: 'Checklist',
    quote: 'Quote',
    pullQuote: 'Pull quote',
    code: 'Code block',
    split: 'Two lanes',
    card: 'Card',
    columns: 'Three columns',
    collapsible: 'Collapsible section',
  },
  alignments: {
    start: 'Align start',
    center: 'Align center',
    end: 'Align end',
    justify: 'Justify',
  },
  slash: {
    paragraph: 'Text',
    h1: 'Heading 1',
    h2: 'Heading 2',
    h3: 'Heading 3',
    bullet: 'Bulleted list',
    number: 'Numbered list',
    check: 'Checklist',
    quote: 'Quote',
    pullQuote: 'Pull quote',
    code: 'Code block',
    split: 'Two lanes',
    divider: 'Divider',
  },
  formats: {
    bold: 'Bold',
    italic: 'Italic',
    underline: 'Underline',
    strikethrough: 'Strikethrough',
    code: 'Inline code',
    highlight: 'Highlight',
    subscript: 'Subscript',
    superscript: 'Superscript',
  },
  link: {
    placeholder: 'Paste or type a link',
    apply: 'Apply',
    remove: 'Remove',
    cancel: 'Cancel',
    label: 'Link URL',
  },
  commands: {
    undo: 'Undo',
    redo: 'Redo',
    link: 'Link',
    divider: 'Divider',
    insertImage: 'Insert image',
    findReplace: 'Find and replace',
    indent: 'Indent',
    outdent: 'Outdent',
    formatting: 'Formatting',
    insertBlock: 'Insert block',
    alignment: 'Alignment',
    defaultAlignment: 'Default alignment',
    plainText: 'Plain text',
    codeLanguage: 'Code language',
    diagram: 'Diagram',
    diagramError: 'Diagram error',
    loadError: 'This document could not be opened, so editing is disabled.',
  },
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
    alignments: { ...defaultEditorMessages.alignments, ...override.alignments },
    slash: { ...defaultEditorMessages.slash, ...override.slash },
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
