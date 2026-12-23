import { type ReactNode, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { coverDockedBars } from './docked-bars.ts';

/**
 * Render at the document root so host transforms, filters, or backdrop
 * filters cannot become the containing block of this fixed-position panel.
 */
export function renderFloatingToolbarPortal(
  root: HTMLElement | null,
  panel: ReactNode
): ReactNode {
  return root ? createPortal(panel, root) : panel;
}

/** A toolbar resting on the keyboard is out of the way while this one is open. */
export function useDockYielding(isOpen: boolean) {
  useLayoutEffect(() => (isOpen ? coverDockedBars() : undefined), [isOpen]);
}
