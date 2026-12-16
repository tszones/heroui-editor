import {
  CalendarClock,
  Languages,
  ListChecks,
  Mic,
  PanelsTopLeft,
  Sigma,
  Smile,
  Star,
} from 'lucide-react';
import { createContext } from 'react';

export const InsertOptions = createContext({
  emoji: true,
  dictation: false,
  embeds: false,
  equations: true,
});

export const insertActions = [
  { id: 'date', icon: CalendarClock },
  { id: 'emoji', icon: Smile },
  { id: 'equation', icon: Sigma },
  { id: 'embed', icon: PanelsTopLeft },
  { id: 'ruby', icon: Languages },
  { id: 'poll', icon: ListChecks },
  { id: 'review', icon: Star },
  { id: 'dictation', icon: Mic },
] as const;

export type InsertAction = (typeof insertActions)[number]['id'];
