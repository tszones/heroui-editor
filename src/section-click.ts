import type { LexicalEditor } from 'lexical';

/** Scrolls to what a `#` link names, in the document or elsewhere on the page. */
export function visitSection(editor: LexicalEditor, url: string): void {
  void import('./section-jump.ts').then(({ goToSection }) => {
    if (!goToSection(editor, url)) window.location.hash = url;
  });
}

/**
 * A link to a section scrolls there: on a click while reading, with Ctrl or
 * Command while writing.
 */
export function registerSectionClick(editor: LexicalEditor): () => void {
  const onClick = (event: MouseEvent) => {
    const { target } = event;
    const link =
      target instanceof Element ? target.closest('a[href^="#"]') : null;
    if (!link || link.closest('[data-block-view]')) return;
    if (editor.isEditable() && !event.ctrlKey && !event.metaKey) return;
    const url = link.getAttribute('href') ?? '';
    event.preventDefault();
    visitSection(editor, url);
  };
  return editor.registerRootListener((root) => {
    root?.addEventListener('click', onClick);
    return () => root?.removeEventListener('click', onClick);
  });
}
