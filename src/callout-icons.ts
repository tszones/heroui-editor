import {
  Bell,
  BookOpen,
  CircleCheck,
  Clock,
  Flame,
  Heart,
  Info,
  Lightbulb,
  Link2,
  Lock,
  type LucideIcon,
  MessageCircle,
  OctagonAlert,
  Pin,
  Rocket,
  Star,
  StickyNote,
  TriangleAlert,
} from 'lucide-react';
import type { CalloutTone } from './callout-tones.ts';

/** Icons a callout can show, by the name saved in the document. */
export const calloutIcons = {
  info: Info,
  lightbulb: Lightbulb,
  check: CircleCheck,
  warning: TriangleAlert,
  stop: OctagonAlert,
  note: StickyNote,
  pin: Pin,
  star: Star,
  heart: Heart,
  flame: Flame,
  rocket: Rocket,
  bell: Bell,
  clock: Clock,
  book: BookOpen,
  message: MessageCircle,
  link: Link2,
  lock: Lock,
} as const satisfies Record<string, LucideIcon>;
export type CalloutIconName = keyof typeof calloutIcons;

const toneIcons: Record<CalloutTone, CalloutIconName> = {
  info: 'info',
  success: 'check',
  warning: 'warning',
  danger: 'stop',
  neutral: 'note',
};

const isIcon = (name: string): name is CalloutIconName =>
  Object.hasOwn(calloutIcons, name);

/** The icon to draw. Null when the writer turned it off. */
export function calloutIconName(
  tone: CalloutTone,
  icon: string
): CalloutIconName | null {
  if (icon === 'none') return null;
  return isIcon(icon) ? icon : toneIcons[tone];
}
