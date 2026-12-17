import { $getSelection, $isRangeSelection, type LexicalEditor } from 'lexical';

import type {
  FloatingAnchor,
  FloatingPanelSize,
} from './floating-toolbar-position.ts';

/**
 * Bottom edge of the editor's own toolbar, which sits above the scrolling
 * surface. The floating panel is a toolbar too, so it is skipped by identity.
 */
function editorToolbarBottom(
  root: HTMLElement,
  panel: HTMLElement | null
): number {
  const frame =
    root.closest('[data-editor-scroll]')?.parentElement ?? root.parentElement;
  if (!frame) return 0;

  const rootTop = root.getBoundingClientRect().top;
  const bottoms = [...frame.querySelectorAll<HTMLElement>('[role="toolbar"]')]
    .filter((toolbar) => toolbar !== panel && !toolbar.contains(root))
    .map((toolbar) => toolbar.getBoundingClientRect().bottom)
    .filter((bottom) => bottom > 0 && bottom <= rootTop + 1);
  return bottoms.length > 0 ? Math.max(...bottoms) : 0;
}

/**
 * Viewport-space bounds of the current text selection, plus the space the
 * editor's own toolbar takes above it. Read from the DOM range, not the Lexical
 * selection, because the range is what the panel has to avoid covering.
 */
export function readSelectionAnchor(
  editor: LexicalEditor,
  panel: HTMLElement | null
): { anchor: FloatingAnchor; topInset: number } | null {
  const root = editor.getRootElement();
  const dom = window.getSelection();
  if (!root || !dom || dom.isCollapsed || dom.rangeCount === 0) return null;

  const isTextSelection = editor.getEditorState().read(() => {
    const current = $getSelection();
    return $isRangeSelection(current) && !current.isCollapsed();
  });
  if (!isTextSelection) return null;

  const range = dom.getRangeAt(0);
  if (
    !root.contains(range.startContainer) ||
    !root.contains(range.endContainer)
  ) {
    return null;
  }
  const rect = range.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return null;
  const frame = root.getBoundingClientRect();

  return {
    anchor: {
      top: rect.top,
      bottom: rect.bottom,
      left: rect.left,
      width: rect.width,
      frame: { left: frame.left, width: frame.width },
    },
    topInset: editorToolbarBottom(root, panel),
  };
}

export function measurePanel(element: HTMLElement | null): FloatingPanelSize {
  if (!element) return { width: 0, height: 0 };
  const rect = element.getBoundingClientRect();
  return { width: rect.width, height: rect.height };
}
