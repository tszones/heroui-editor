let moved = false;

if (typeof window !== 'undefined')
  for (const type of ['pushState', 'popstate'])
    window.addEventListener(type, () => {
      moved = true;
    });

/**
 * Starts a page at its top after a move inside the site. The page the site was
 * opened with stays where it is: somebody may have scrolled it before the
 * scripts were ready, or reloaded it halfway down.
 */
export function startAtTop() {
  if (moved) window.scrollTo({ top: 0, behavior: 'instant' });
}
