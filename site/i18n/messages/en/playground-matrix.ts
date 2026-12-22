/** Rows of the capability table on the Playground page. */
export const playgroundMatrix = [
  {
    key: 'blocks',
    capability: 'Base blocks',
    status: 'always',
    detail:
      'Headings, paragraphs, lists, checklists, quotes, dividers, links, inline formats, tables, code with Prism, Mermaid diagrams and image URL blocks. No Editor prop turns these off.',
  },
  {
    key: 'code',
    capability: 'Code block wrapping',
    status: 'configurable',
    detail:
      'codeBlockWrap defaults to true and wraps long lines inside code blocks. Set it to false to keep lines on one line with horizontal scrolling.',
  },
  {
    key: 'extended',
    capability: 'Extended blocks and schema',
    status: 'configurable',
    detail:
      'extendedNodes registers pull quotes, columns, cards, collapsible sections, ruby, polls, reviews, equations, embeds, comments and suggestions.',
  },
  {
    key: 'chrome',
    capability: 'Editing controls',
    status: 'configurable',
    detail:
      'toolbar (full, compact or hidden), toolbarPosition (top or bottom), slashMenu, selectionToolbar, blockHandle, tableHoverActions, contextMenu and statusBar. variants changes the table, heading, floating toolbar and slash menu appearance. Find and replace stays available.',
  },
  {
    key: 'writing',
    capability: 'Writing tools',
    status: 'configurable',
    detail:
      'emoji, mentions, completions, dictation, textPatterns, maxLength, placeholder, locale, uploadImage, imageUploadTarget and uploadFile. Dictation depends on browser support.',
  },
  {
    key: 'comments',
    capability: 'Comments',
    status: 'configurable',
    detail:
      'comments adds the selection action; CommentsPanel is rendered by this page as app composition. Threads stay in the document with no backend.',
  },
  {
    key: 'suggestions',
    capability: 'AI suggestions',
    status: 'configurable',
    detail:
      'suggestionsPanel renders SuggestionsPanel for proposeDiff markers. The mock button is local; no provider-backed AI or chat exists yet.',
  },
  {
    key: 'readonly',
    capability: 'Read only, theme and language',
    status: 'configurable',
    detail:
      'readOnly disables editing. The site header controls theme and language and persists both.',
  },
  {
    key: 'tables',
    capability: 'Table hover actions',
    status: 'configurable',
    detail:
      'tableHoverActions adds compact insert row below, delete row, insert column right and delete column controls on editable tables. Deleting a column opens an AlertDialog for confirmation, and the delete-column button is disabled when only one column remains. Table actions in the toolbar stay available, and the hover controls hide in read-only views.',
  },
  {
    key: 'toolbarSource',
    capability: 'Custom toolbar source',
    status: 'source',
    detail:
      'toolbar accepts a ReactElement. Editable button source lives in the source registry and is not generated from config JSON.',
  },
  {
    key: 'backend',
    capability: 'Collaboration, chat and provider AI',
    status: 'unavailable',
    detail:
      'Real-time collaboration, chat sessions and provider-backed AI are outside this build.',
  },
];
