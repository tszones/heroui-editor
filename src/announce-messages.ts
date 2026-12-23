import { first } from './first-texts.ts';
/** What a screen reader says after a change. None of it is shown. */
export const announcements = {
  ...first.announcements,
  undone: 'Undone',
  redone: 'Redone',
  nothingToUndo: 'Nothing to undo',
  nothingToRedo: 'Nothing to redo',
  formatOn: '{format} on',
  formatOff: '{format} off',
  changed: 'Changed to {block}',
  inserted: '{block} inserted',
  deleted: '{block} deleted',
  blocksDeleted: '{count} blocks deleted',
  duplicated: 'Duplicated',
  done: '{action}: done',
  /** A collapsible section. */
  opened: '{block} opened',
  closed: '{block} closed',
  level: 'Level {level}',
  replaced: 'Replaced: {count}',
  tabLeaves: 'Tab now leaves the text',
};
