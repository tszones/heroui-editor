import { $getRoot, type EditorState, type LexicalEditor } from 'lexical';
import { $footnotesOf, $getFootnoteLook } from './footnote-data.ts';
import { type FootnoteLook, isFootnoteLook } from './footnote-look.ts';

const escapeText = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/** The notes after the text in HTML that `importHtml` reads back. */
export function footnoteHtmlOf(
  editor: LexicalEditor,
  state: EditorState
): string {
  const { notes, look } = state.read(
    () => ({
      notes: $footnotesOf($getRoot()).map(({ number, note }) => ({
        number,
        note,
      })),
      look: $getFootnoteLook(),
    }),
    { editor }
  );
  if (notes.length === 0) return '';
  const items = notes
    .map(
      ({ number, note }) =>
        `<li id="fn-${number}"><span>${escapeText(note).replaceAll('\n', '<br>')}</span> <a href="#fnref-${number}" aria-label="Back to footnote ${number}">↩</a></li>`
    )
    .join('');
  return `<section data-footnotes="${look}"><ol>${items}</ol></section>`;
}

/** Removes the notes section from imported HTML and returns its look. */
export function takeFootnoteHtml(dom: Document): FootnoteLook | undefined {
  const sections = [...dom.querySelectorAll('section[data-footnotes]')];
  let look: FootnoteLook | undefined;
  for (const section of sections) {
    const own = section.getAttribute('data-footnotes');
    if (isFootnoteLook(own)) look = own;
    for (const sup of section.ownerDocument.querySelectorAll(
      'sup[data-footnote]'
    )) {
      if (sup.hasAttribute('data-note')) continue;
      const number = sup.getAttribute('data-footnote');
      const item = number ? section.querySelector(`#fn-${number}`) : null;
      const text = item?.querySelector('span')?.textContent?.trim();
      if (text) sup.setAttribute('data-note', text);
    }
    section.remove();
  }
  return look;
}
