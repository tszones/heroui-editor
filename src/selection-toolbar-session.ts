import {
  $getSelection,
  $isRangeSelection,
  $setSelection,
  type BaseSelection,
  type LexicalEditor,
  SKIP_SCROLL_INTO_VIEW_TAG,
} from 'lexical';
import { getEditorControlSnapshot } from './editor-control-store.ts';
import type { ToolbarPosition } from './selection-toolbar-geometry.ts';
import type { PlacementOptions } from './selection-toolbar-measure.ts';

export interface SelectionToolbarOptions extends PlacementOptions {
  /** Stay open for the editor's own selection while focus is elsewhere. */
  keepOpen: boolean;
}

/** `tools` shows the buttons; the other views replace them with one field. */
export type SelectionToolbarView = 'tools' | 'link' | 'comment' | 'suggest';

export interface SelectionToolbarSnapshot {
  open: boolean;
  view: SelectionToolbarView;
  /** Text the open field applies to. */
  draft: BaseSelection | null;
  position: ToolbarPosition | null;
  /** Widest the toolbar can get before it has to wrap or drop controls. */
  availableWidth: number;
}

export const closed: SelectionToolbarSnapshot = {
  open: false,
  view: 'tools',
  draft: null,
  position: null,
  availableWidth: Number.POSITIVE_INFINITY,
};

export function sameSnapshot(
  a: SelectionToolbarSnapshot,
  b: SelectionToolbarSnapshot
): boolean {
  const from = a.position;
  const to = b.position;
  return (
    a.open === b.open &&
    a.view === b.view &&
    a.availableWidth === b.availableWidth &&
    from?.top === to?.top &&
    from?.left === to?.left &&
    from?.anchorX === to?.anchorX &&
    from?.width === to?.width &&
    from?.side === to?.side
  );
}

/** Put the caret back in the document without moving the selection or page. */
export function returnToEditor(editor: LexicalEditor): void {
  const root = editor.getRootElement();
  // Focus may put the browser's caret at the start, and Lexical would read that.
  const kept =
    root && document.activeElement !== root
      ? editor.read(() => $getSelection()?.clone() ?? null)
      : null;
  root?.focus({ preventScroll: true });
  editor.update(
    () => {
      const selection = kept ?? $getSelection();
      if (selection) $setSelection(selection.clone());
    },
    { tag: SKIP_SCROLL_INTO_VIEW_TAG }
  );
}

/** Text or cells are selected, and nothing is being composed. */
export function canFormat(editor: LexicalEditor): boolean {
  if (!editor.isEditable() || editor.isComposing()) return false;
  const { kind } = getEditorControlSnapshot(editor).selection;
  return kind !== 'none' && kind !== 'node';
}

/** Changes whenever the selection covers something else. */
export function selectionSignature(editor: LexicalEditor): string {
  return editor.getEditorState().read(() => {
    const selection = $getSelection();
    if (!selection) return '';
    if (!$isRangeSelection(selection))
      return selection
        .getNodes()
        .map((node) => node.getKey())
        .join();
    const { anchor, focus } = selection;
    return `${anchor.key}:${anchor.offset}:${focus.key}:${focus.offset}`;
  });
}
