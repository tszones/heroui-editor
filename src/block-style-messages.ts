import { first } from './first-texts.ts';
export const blockStyles = {
  ...first.blockStyles,
  /** Options and problems of a block from `extensions`. */
  settings: '{block} options',
  open: 'Block style',
  sideHeader: 'Side header',
  totals: 'Total row',
  compact: 'Compact',
  wrap: 'Wrap lines',
  lineNumbers: 'Line numbers',
  fold: 'Fold long code',
  showAll: 'Show all {count} lines',
  showLess: 'Show less',
  fileName: 'File name',
};

export const callout = {
  ...first.callout,
  change: 'Icon and tone',
  tone: 'Tone',
  icon: 'Icon',
  noIcon: 'No icon',
  info: 'Info',
  success: 'Success',
  warning: 'Warning',
  danger: 'Danger',
  neutral: 'Neutral',
};

/** Names of the icons a callout can show. */
export const calloutIcons = {
  info: 'Info',
  lightbulb: 'Light bulb',
  check: 'Check mark',
  warning: 'Warning sign',
  stop: 'Stop sign',
  note: 'Note',
  pin: 'Pin',
  star: 'Star',
  heart: 'Heart',
  flame: 'Flame',
  rocket: 'Rocket',
  bell: 'Bell',
  clock: 'Clock',
  book: 'Book',
  message: 'Message',
  link: 'Link',
  lock: 'Lock',
};
