import type { LucideIcon } from 'lucide-react';
import { forwardRef } from 'react';
import { cn } from './cn.ts';

function withClass(Icon: LucideIcon, rightToLeft: string): LucideIcon {
  return forwardRef(({ className, ...props }, ref) => (
    <Icon ref={ref} className={cn(rightToLeft, className)} {...props} />
  ));
}

/** An icon that shows where text starts, or which way is back. */
export const mirrored = (Icon: LucideIcon) =>
  withClass(Icon, 'rtl:-scale-x-100');

/**
 * Three lines with a mark before each. The marks change sides but stay
 * readable: a mirrored digit or tick would be wrong.
 */
export const listIcon = (Icon: LucideIcon) =>
  withClass(
    Icon,
    'rtl:[&>path:nth-child(-n+3)]:-translate-x-2.25 rtl:[&>path:nth-child(n+4)]:translate-x-3.25'
  );
