/** The section a link of this document names, or null for any other link. */
export function sectionOf(url: string): string | null {
  if (!/^#./.test(url)) return null;
  try {
    return decodeURIComponent(url.slice(1));
  } catch {
    return url.slice(1);
  }
}
