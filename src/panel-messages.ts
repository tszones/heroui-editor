/** Copy of the menus and panels that a project adds itself. */
export const panelMessages = {
  toolbar: { more: 'More tools' },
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
  empty: {
    label: 'Start a document',
    openFile: 'Drop a Markdown or text file',
    wrongFile: 'Choose a Markdown or text file up to 2 MB.',
  },
};

export type PanelMessages = typeof panelMessages;
