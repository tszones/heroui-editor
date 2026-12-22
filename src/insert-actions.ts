import { CalendarClock, Mic, Smile } from 'lucide-react';
import { poll, review, ruby } from './built-in/annotations.ts';
import { embed, equation } from './built-in/media.ts';

/** Menu items that open a dialog before anything is inserted. */
export const insertActions = [
  { id: 'date', icon: CalendarClock },
  { id: 'emoji', icon: Smile },
  { id: 'equation', icon: equation.icon },
  { id: 'embed', icon: embed.icon },
  { id: 'ruby', icon: ruby.icon },
  { id: 'poll', icon: poll.icon },
  { id: 'review', icon: review.icon },
  { id: 'dictation', icon: Mic },
] as const;

export type InsertAction = (typeof insertActions)[number]['id'];
