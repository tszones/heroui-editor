import { mergeRegister } from '@lexical/utils';
import type { LexicalEditor } from 'lexical';
import { focusDocument } from './block-focus.ts';
import { isEditingArea } from './editing-area.ts';

/**
 * Undo can take away the caption that has the focus. The browser then focuses
 * nothing, and no key would reach the document any more.
 */
export function registerCaptionFocus(editor: LexicalEditor): () => void {
  let field: Element | null = null;
  return mergeRegister(
    editor.registerRootListener((root) => {
      if (!root) return;
      const events = new AbortController();
      root.addEventListener(
        'focusin',
        ({ target }) => {
          const isCaption = target !== root && isEditingArea(root, target);
          field = isCaption && target instanceof Element ? target : null;
        },
        { signal: events.signal }
      );
      return () => events.abort();
    }),
    editor.registerUpdateListener(() => {
      if (!field || field.isConnected) return;
      const { activeElement, body } = field.ownerDocument;
      field = null;
      if (activeElement === body) focusDocument(editor);
    })
  );
}
