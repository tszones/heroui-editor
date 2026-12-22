import { textStyleNames } from './text-style-names.ts';

export const writing = {
  fontFamily: 'Font family',
  fontSize: 'Font size',
  ...textStyleNames,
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
  image: 'Image',
  duplicateBlock: 'Duplicate',
  deleteBlock: 'Delete',
  removeLink: 'Remove link',
  overLimit: 'Over the limit',
  latex: 'LaTeX',
  latexPlaceholder: 'x^2 + y^2 = r^2',
};

export const image = {
  editTitle: 'Edit image',
  insertTitle: 'Insert image',
  urlLabel: 'Image URL',
  urlPlaceholder: 'https://…',
  altLabel: 'Alt text',
  altPlaceholder: 'Describe the image',
  embedded: 'Embedded image',
  change: 'Change',
  chooseFile: 'Or choose a file',
  uploadFailed: 'Upload failed. Try again or use an image URL.',
  invalidUrl: 'Use an HTTP or HTTPS image URL or a path starting with /.',
  cancel: 'Cancel',
  save: 'Save',
  insert: 'Insert',
  uploading: 'Uploading…',
  edit: 'Edit image',
  remove: 'Remove image',
  couldNotLoad: 'Image could not be loaded',
  altCouldNotLoad: '{alt} — image could not be loaded',
};

export const table = {
  rows: 'Rows',
  columns: 'Columns',
  insert: 'Insert table',
  actions: 'Table actions',
  label: 'Table',
  above: 'Insert row above',
  below: 'Insert row below',
  left: 'Insert column left',
  right: 'Insert column right',
  header: 'Toggle header row',
  deleteRow: 'Delete row',
  deleteColumn: 'Delete column',
  deleteTable: 'Delete table',
  deleteColumnTitle: 'Delete column?',
  deleteColumnDescription:
    'This removes the current column from the table. You can undo the change.',
  deleteColumnConfirm: 'Delete column',
  cancel: 'Cancel',
  closeDialog: 'Close dialog',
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
  label: 'More formatting',
  clear: 'Clear formatting',
};

export const outline = {
  label: 'Outline',
  menuLabel: 'Document outline',
  untitled: 'Untitled heading',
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

export const floatingToolbar = { label: 'Selection formatting' };

export const blocks = {
  paragraph: 'Text',
  h1: 'Heading 1',
  h2: 'Heading 2',
  h3: 'Heading 3',
  h4: 'Heading 4',
  h5: 'Heading 5',
  h6: 'Heading 6',
  bullet: 'Bulleted list',
  number: 'Numbered list',
  check: 'Checklist',
  quote: 'Quote',
  pullQuote: 'Pull quote',
  code: 'Code block',
  callout: 'Callout',
  split: 'Two lanes',
  card: 'Card',
  columns: 'Three columns',
  collapsible: 'Collapsible section',
};

/** Names of the theme colors in the text color and highlight menus. */
export const colors = {
  default: 'Default',
  muted: 'Muted',
  accent: 'Accent',
  success: 'Green',
  warning: 'Amber',
  danger: 'Red',
  none: 'No highlight',
};

export const alignments = {
  start: 'Align start',
  center: 'Align center',
  end: 'Align end',
  justify: 'Justify',
};

export const slash = {
  paragraph: 'Text',
  h1: 'Heading 1',
  h2: 'Heading 2',
  h3: 'Heading 3',
  h4: 'Heading 4',
  bullet: 'Bulleted list',
  number: 'Numbered list',
  check: 'Checklist',
  quote: 'Quote',
  pullQuote: 'Pull quote',
  code: 'Code block',
  callout: 'Callout',
  split: 'Two lanes',
  columns: 'Three columns',
  card: 'Card',
  collapsible: 'Collapsible section',
  table: 'Table',
  image: 'Image',
  divider: 'Divider',
};

/** Short markers that contain words. Symbol hints such as `#` stay on the item. */
export const slashHints = {
  split: 'front / back',
  card: 'title / body',
  collapsible: 'toggle',
};

export const formats = {
  bold: 'Bold',
  italic: 'Italic',
  underline: 'Underline',
  strikethrough: 'Strikethrough',
  code: 'Inline code',
  highlight: 'Highlight',
  subscript: 'Subscript',
  superscript: 'Superscript',
};

export const link = {
  placeholder: 'Paste or type a link',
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

export { commands } from './command-names.ts';
