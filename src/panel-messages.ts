import { first } from './first-texts.ts';

/** Copy of the menus and panels that a project adds itself. */
export const panelMessages = {
  footnote: {
    label: 'Footnote',
    text: 'Footnote text',
    notes: 'Footnotes',
    look: 'Footnote layout',
    end: 'At the end',
    side: 'Beside the text',
    empty: 'Add note text',
    back: 'Back to footnote {number}',
    ref: 'Footnote {number}',
    remove: 'Remove footnote',
  },
  toolbar: first.toolbar,
  mentions: { label: 'Mention' },
  emoji: {
    label: 'Emoji',
    recent: 'Recent',
    results: 'Results',
    people: 'Faces and hands',
    nature: 'Nature',
    food: 'Food',
    activity: 'Activities',
    objects: 'Objects',
    symbols: 'Symbols',
  },
  /**
   * For each character its name, then more words that find it: `'😀': 'happy
   * smile'`. English has the names built in.
   */
  emojiNames: {} as Record<string, string>,
  status: {
    label: 'Document status',
    saved: 'Saved',
    waiting: 'Not saved yet',
    saving: 'Saving…',
    failed: 'Could not save',
    retry: 'Try again',
    words: '{count} words',
    characters: '{count} characters',
    minutes: '{count} min read',
    goal: 'Word goal',
    reached: 'Goal reached',
    lowerGoal: 'Lower the goal',
    raiseGoal: 'Raise the goal',
  },
  upload: {
    label: 'Uploads',
    progress: '{count} of {total} uploaded',
    someFailed: '{count} of {total} failed',
    failed: 'Upload failed',
    done: 'Uploaded',
    retry: 'Try again',
    cancel: 'Cancel',
  },
  empty: {
    label: 'Start a document',
    openFile: 'Drop a Markdown or text file',
    wrongFile: 'Choose a Markdown or text file up to 2 MB.',
  },
};

export type PanelMessages = typeof panelMessages;
