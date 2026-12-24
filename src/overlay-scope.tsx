import { createContext, type ReactNode, useContext, useMemo } from 'react';

export interface OverlayScope {
  /** Offer comments on the selection toolbar. `Editor` sets it. */
  comments: boolean;
  commentAuthor?: string;
  /** Stay open without focus and while the page scrolls, for a gallery. */
  keepOpen: boolean;
  /** Render inside this positioned element instead of at the document root. */
  container: HTMLElement | null;
  /** Block ids under "Recent" until something is chosen, for example saved ones. */
  recentBlocks: readonly string[];
}

export const OverlayContext = createContext<OverlayScope>({
  comments: false,
  keepOpen: false,
  container: null,
  recentBlocks: [],
});

/**
 * Settings for every selection toolbar and slash menu below it, so a copied
 * style needs no extra props.
 */
export function EditorOverlayScope({
  children,
  ...scope
}: Partial<OverlayScope> & { children: ReactNode }) {
  const parent = useContext(OverlayContext);
  const value = useMemo(
    () => ({ ...parent, ...scope }),
    // eslint-disable-next-line
    [parent, scope.comments, scope.commentAuthor, scope.keepOpen, scope.container, scope.recentBlocks]
  );
  return (
    <OverlayContext.Provider value={value}>{children}</OverlayContext.Provider>
  );
}
