import { first } from './first-texts.ts';

export { alignments } from './alignment-names.ts';

export const writing = {
  ...first.writing,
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
  includeTime: 'Include time',
  emoji: 'Emoji',
  searchEmoji: 'Search emoji',
  noResults: 'No results',
  suggestions: 'Suggestions',
  inline: 'Inline equation',
  embed: 'Embed',
  embedUrl: 'YouTube, Figma or X URL',
  invalidEmbed: 'Enter a supported public link.',
  blockActions: 'Block actions',
  blockActionsHint: 'Block actions',
  searchActions: 'Search actions',
  anyBlock: 'Block',
  blockSelected: '{block} selected',
  blocksSelected: '{count} blocks selected',
  blocksMoved: 'Moved to {position} of {count}',
  back: 'Back',
  turnInto: 'Turn into',
  copyBlock: 'Copy to clipboard',
  /** No longer shown. Kept so that existing translations still compile. */
  move: 'Move',
  moveUp: 'Move up',
  moveDown: 'Move down',
  insertBelow: 'Insert below',
  insertBlockBelow: 'Insert {block} below',
  table: 'Table',
  duplicateBlock: 'Duplicate',
  deleteBlock: 'Delete',
  removeLink: 'Remove link',
  latex: 'LaTeX',
  latexPlaceholder: 'x^2 + y^2 = r^2',
};

export const find = {
  findLabel: 'Find',
  findPlaceholder: 'Find',
  inDocument: 'Find in document',
  replaceWith: 'Replace with',
  replace: 'Replace',
  replaceAll: 'Replace all',
  matchCase: 'Match case',
  previousMatch: 'Previous match',
  nextMatch: 'Next match',
  toggleReplace: 'Toggle replace',
  close: 'Close find',
  matchCount: '{index} of {count}',
  noMatches: 'No matches',
  wholeWord: 'Whole words',
  results: 'Search results',
  moreMatches: '{count} more matches',
  replaceAllShort: 'All',
  done: 'Done',
};

export const moreFormats = {
  ...first.moreFormats,
  clear: 'Clear formatting',
};

export const outline = {
  ...first.outline,
  menuLabel: 'Document outline',
  untitled: 'Untitled heading',
  copyLink: 'Copy link to section',
  empty: 'Add a heading to see it here.',
  expand: 'Expand',
  collapse: 'Collapse',
  previous: 'Previous section',
  next: 'Next section',
};

export const code = {
  copy: 'Copy',
  copyAria: 'Copy code',
  copied: 'Copied',
  copyFailed: 'Copy failed',
};

export const selectionToolbar = { label: 'Selection formatting' };

export const { blocks } = first;

export const { colors } = first;

export const { formats } = first;

export const link = {
  placeholder: 'Paste or type a link',
  placeholderSections: 'Paste a link or find a heading',
  apply: 'Apply',
  remove: 'Remove',
  cancel: 'Cancel',
  label: 'Link URL',
  panel: 'Link',
  text: 'Text',
  visit: 'Open link',
  copy: 'Copy link',
  copied: 'Copied',
  edit: 'Edit link',
  invalid: 'Use a web address, an email address or a path starting with /.',
  search: 'Search pages or paste a link',
  pages: 'Pages',
  noPages: 'No pages found',
  searchFailed: 'Search failed. You can still paste a link.',
  linkTo: 'Link to {url}',
};

export const { keys } = first;

export { commands } from './command-names.ts';
