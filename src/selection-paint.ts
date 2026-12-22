import type { LexicalEditor } from 'lexical';
import { addHighlights } from './find-highlights.ts';
import { $selectionRange } from './selection-toolbar-measure.ts';

const painted = new WeakMap<LexicalEditor, () => void>();

/**
 * Browsers stop drawing the selection once another field has focus. Draw it
 * again while the toolbar is still working on that text.
 */
export function paintSelection(editor: LexicalEditor, active: boolean): void {
  painted.get(editor)?.();
  painted.delete(editor);
  if (!active || !globalThis.CSS?.highlights) return;
  const root = editor.getRootElement();
  const native = window.getSelection();
  // An open menu makes the page inert, and inert text shows no selection.
  const drawn = native && !native.isCollapsed && !root?.closest('[inert]');
  if (drawn && root?.contains(native.anchorNode)) return;
  const range = editor.read(() => $selectionRange(editor));
  if (range)
    painted.set(editor, addHighlights('heroui-selection', [range], -3));
}
