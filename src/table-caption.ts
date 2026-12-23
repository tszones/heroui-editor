import { type LexicalEditor, type LexicalNode, setDOMUnmanaged } from 'lexical';
import { blockSlots } from './block-slots.ts';
import { $renderedLook } from './block-style-dom.ts';

/** Makes room for the title when there is one, or when the style asks for it. */
export function $renderTableCaption(
  editor: LexicalEditor,
  node: LexicalNode,
  element: HTMLElement
): void {
  const table =
    element instanceof HTMLTableElement
      ? element
      : element.querySelector('table');
  const rendered = $renderedLook(editor, node);
  if (!table || !rendered) return;
  const { look, style } = rendered;
  const shown =
    look.caption !== '' || (style?.asksCaption === true && editor.isEditable());
  const current = table.caption;
  if (!shown) {
    current?.remove();
    blockSlots(editor, 'caption').set(node.getKey(), null);
    return;
  }
  const caption = current ?? table.createCaption();
  if (!current) {
    caption.contentEditable = 'false';
    caption.setAttribute('data-block-caption', '');
    setDOMUnmanaged(caption, { captureSelection: true });
  }
  // A row added at the top lands before it. Lexical would count it as a row.
  if (table.firstChild !== caption)
    table.insertBefore(caption, table.firstChild);
  blockSlots(editor, 'caption').set(node.getKey(), caption);
}
