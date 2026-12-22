/** Keeps letters of every script, so a Chinese heading gets a readable link. */
function slug(text: string): string {
  return (
    text
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 80) || 'section'
  );
}

/**
 * The id of every heading on a page, from the heading texts in document order.
 * Repeats get `-2`, `-3`. A heading without text has no id (`undefined`), but
 * keep it in the list so positions match.
 *
 * The reader and any “copy link to heading” must both use this function;
 * changing the rule breaks links people have already shared.
 */
export function headingAnchors(
  texts: readonly string[],
  prefix = ''
): (string | undefined)[] {
  const used = new Set<string>();
  const next = new Map<string, number>();
  return texts.map((text) => {
    if (!text.trim()) return undefined;
    const base = prefix + slug(text);
    let n = next.get(base) ?? 1;
    let id = n > 1 ? `${base}-${n}` : base;
    while (used.has(id)) id = `${base}-${++n}`;
    next.set(base, n + 1);
    used.add(id);
    return id;
  });
}
