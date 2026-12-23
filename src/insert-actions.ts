import { poll, review, ruby } from './built-in/annotations.ts';
import { embed, equation } from './built-in/media.ts';
import { lateIcon } from './late-icon.tsx';

/** Menu items that open a dialog before anything is inserted. */
export const insertActions = [
  { id: 'date', icon: lateIcon('CalendarClock') },
  { id: 'footnote', icon: lateIcon('Superscript'), isInline: true },
  { id: 'emoji', icon: lateIcon('Smile') },
  { id: 'equation', icon: equation.icon },
  { id: 'embed', icon: embed.icon },
  { id: 'ruby', icon: ruby.icon },
  { id: 'poll', icon: poll.icon },
  { id: 'review', icon: review.icon },
  { id: 'dictation', icon: lateIcon('Mic') },
] as const;

export type InsertAction = (typeof insertActions)[number]['id'];

const blockActions = new Set<InsertAction>(['embed', 'poll', 'review']);

/** The others go into the sentence. An equation can do both. */
export const isBlockAction = (id: InsertAction) => blockActions.has(id);
