/** Wouter updates history without the browser's native fragment scrolling. */
export function navigateToDocSearchResult(
  href: string,
  navigate: (href: string) => void
) {
  navigate(href);
  const id = href.split('#')[1];
  if (id) {
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
  }
}
