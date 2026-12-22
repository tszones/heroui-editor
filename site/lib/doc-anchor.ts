/**
 * Fragment (anchor) handling for the docs shell.
 *
 * Cross-page links keep their fragment in `window.location` but the SPA router
 * never performs the native anchor scroll, so the docs shell resolves the
 * fragment itself after the target page renders.
 */

/** Parsed fragment id without the leading `#`, or `null` when absent/empty. */
export function anchorId(hash: string): string | null {
  if (!hash.startsWith('#')) return null;
  let id: string;
  try {
    id = decodeURIComponent(hash.slice(1));
  } catch {
    // A malformed percent escape cannot name a rendered heading; treat it as
    // an absent fragment instead of throwing during navigation.
    return null;
  }
  return id.length > 0 ? id : null;
}

export type DocScrollTarget = { kind: 'top' } | { kind: 'anchor'; id: string };

/**
 * Decide where a navigation should scroll.
 *
 * A fragment that names a heading on the target page scrolls to that heading;
 * anything else (no fragment, or a fragment that does not match a heading)
 * scrolls to the top like a fresh page load, instead of leaving the previous
 * page's scroll position behind.
 */
export function resolveDocScroll(
  hash: string,
  findHeading: (id: string) => unknown
): DocScrollTarget {
  const id = anchorId(hash);
  if (id !== null && findHeading(id)) return { kind: 'anchor', id };
  return { kind: 'top' };
}
