import { type ReactNode, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { useOverlayRoot } from './fullscreen.tsx';

/** Stable client-only DOM root; server and hydration snapshots keep SSR markup intact. */
const subscribeToPortalRoot = () => () => {};

export function useFloatingToolbarPortalRoot(): HTMLElement | null {
  const overlayRoot = useOverlayRoot();
  return useSyncExternalStore(
    subscribeToPortalRoot,
    () => overlayRoot,
    () => null
  );
}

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
