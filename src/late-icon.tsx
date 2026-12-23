import type { LucideIcon } from 'lucide-react';
import { forwardRef, useSyncExternalStore } from 'react';

type Icons = typeof import('./menu-icons.ts').menuIcons;

let icons: Icons | null = null;
const listeners = new Set<() => void>();

/** Called with the part whose menus show them. */
export function giveMenuIcons(all: Icons): void {
  icons = all;
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/**
 * An icon that only menus show, so it comes with the first menu. Before that it
 * keeps its place.
 */
export const lateIcon = (name: keyof Icons): LucideIcon =>
  forwardRef((props, ref) => {
    const all = useSyncExternalStore(
      subscribe,
      () => icons,
      () => null
    );
    const Icon = all?.[name];
    return Icon ? (
      <Icon ref={ref} {...props} />
    ) : (
      <svg ref={ref} aria-hidden="true" className={props.className} />
    );
  });
