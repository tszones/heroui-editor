import { layoutNames } from './layout-names.ts';

export const files = {
  uploading: 'Uploading {name}',
  failed: 'Upload failed.',
  offline: "You're offline. The upload restarts when you're back online.",
  invalid: 'The upload finished without a usable address.',
  unfinished: 'This upload did not finish. Add the file again.',
  cannotPlay: "This browser can't play the video.",
  retry: 'Try again',
  cancel: 'Cancel upload',
  remove: 'Remove',
  width: 'Video width',
};

export const list = {
  numbering: 'List numbering',
  style: 'Number style',
  start: 'Start at',
  continue: 'Continue previous list',
  numbers: 'Numbers',
  lowerLetters: 'Lowercase letters',
  upperLetters: 'Uppercase letters',
  lowerRoman: 'Lowercase Roman numerals',
  upperRoman: 'Uppercase Roman numerals',
  parentheses: 'Numbers in parentheses',
  chinese: 'Chinese numerals',
  levels: 'A different style per level',
};

export const slash = {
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
  ...layoutNames,
  table: 'Table',
  image: 'Image',
  video: 'Video',
  file: 'File',
  divider: 'Divider',
};

/** Short markers that contain words. Symbol hints such as `#` stay on the item. */
export const slashHints = {
  split: 'side by side',
  card: 'title / body',
  collapsible: 'toggle',
};
