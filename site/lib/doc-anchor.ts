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

// Both installation guides have the same two section IDs. Their heights and
// heading nodes change on a library switch even when the TOC length does not.
export function followInstallSection(container: HTMLElement, id: string) {
  let heading: HTMLElement | null = null;
  let frame = 0;
  let follow = true;
  const track = () => {
    if (!heading?.isConnected || !heading.getClientRects().length) return;
    const rect = heading.getBoundingClientRect();
    follow = rect.bottom > 0 && rect.top < window.innerHeight;
  };
  const collect = () => {
    const next = document.getElementById(id);
    // Reversing a pending switch reveals the same node that Suspense hid.
    if (!next || !container.contains(next) || !next.getClientRects().length) {
      heading = null;
      cancelAnimationFrame(frame);
      return;
    }
    if (next === heading) return;
    heading = next;
    if (!follow) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (next.isConnected && anchorId(location.hash) === id) {
        next.scrollIntoView({ block: 'start' });
      }
    });
  };
  const observer = new MutationObserver(collect);
  observer.observe(container, { childList: true });
  window.addEventListener('scroll', track, { passive: true });
  collect();
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener('scroll', track);
  };
}
