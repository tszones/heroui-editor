/**
 * Safari writes the space beside a bold word or a link as a non-breaking one in
 * a marked span. Kept, it stops lines from wrapping there and hides the words
 * from search. Non-breaking spaces the author typed carry no mark and stay.
 */
export function importSpaces(document: Document): void {
  for (const span of document.querySelectorAll('.Apple-converted-space'))
    span.replaceWith((span.textContent ?? '').replaceAll('\u00a0', ' '));
}
