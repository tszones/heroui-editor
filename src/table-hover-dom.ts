import { $isTableCellNode } from '@lexical/table';
import {
  $getNearestNodeFromDOMNode,
  $getNodeByKey,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';

import {
  sameTableHoverLayout,
  type TableHoverSelection,
} from './table-hover-measure.ts';
import { $selectedCell } from './table-insert.ts';

export function tableHoverOverlay(container: HTMLElement): HTMLElement | null {
  return container.querySelector<HTMLElement>('[data-table-hover-actions]');
}

export function tableCellKeyFor(
  editor: LexicalEditor,
  cell: Element
): NodeKey | null {
  const root = editor.getRootElement();
  if (!root || !root.contains(cell)) return null;
  return editor.getEditorState().read(
    () => {
      const node = $getNearestNodeFromDOMNode(cell);
      return $isTableCellNode(node) ? node.getKey() : null;
    },
    { editor }
  );
}

export function selectedTableCellKey(editor: LexicalEditor): NodeKey | null {
  return editor.getEditorState().read(() => $selectedCell()?.getKey() ?? null);
}

export function tableHoverFocusFlags(
  editor: LexicalEditor,
  container: HTMLElement
): { focusInOverlay: boolean; focusInRoot: boolean } {
  const active = document.activeElement;
  const overlay = tableHoverOverlay(container);
  return {
    focusInOverlay: Boolean(overlay && active && overlay.contains(active)),
    focusInRoot: Boolean(editor.getRootElement()?.contains(active)),
  };
}

export function tableHoverEscape(
  editor: LexicalEditor,
  container: HTMLElement,
  event: KeyboardEvent
): { inOverlay: boolean; inRoot: boolean } {
  const active = document.activeElement;
  const overlay = tableHoverOverlay(container);
  const target = event.target;
  return {
    inOverlay: Boolean(
      overlay &&
        active &&
        overlay.contains(active) &&
        (active instanceof HTMLElement || active instanceof SVGElement)
    ),
    inRoot: Boolean(
      target instanceof Node && editor.getRootElement()?.contains(target)
    ),
  };
}

export function updateTableHoverFromEditor(
  editor: LexicalEditor,
  container: HTMLElement,
  active: TableHoverSelection | null,
  apply: (next: TableHoverSelection | null) => void,
  measure: (key: NodeKey) => TableHoverSelection | null
): void {
  if (!editor.isEditable()) {
    if (active) apply(null);
    return;
  }
  const key = selectedTableCellKey(editor);
  const { focusInOverlay, focusInRoot } = tableHoverFocusFlags(
    editor,
    container
  );
  if (!key) {
    if (active) apply(null);
    if (focusInOverlay) editor.focus();
    return;
  }
  if (!active && !focusInRoot && !focusInOverlay) return;
  const next = measure(key);
  if (!next) {
    if (active) apply(null);
    return;
  }
  if (!active || !sameTableHoverLayout(active, next)) apply(next);
}

export function focusTableCell(editor: LexicalEditor, cellKey: NodeKey): void {
  editor.update(
    () => {
      const cell = $getNodeByKey(cellKey);
      if ($isTableCellNode(cell)) cell.selectStart();
    },
    { discrete: true }
  );
  editor.focus();
}

export function syncTableHoverSelection(
  editor: LexicalEditor,
  active: TableHoverSelection | null,
  apply: (next: TableHoverSelection | null) => void,
  measure: (key: NodeKey) => TableHoverSelection | null
): void {
  if (!editor.isEditable()) {
    if (active) apply(null);
    return;
  }
  const key = selectedTableCellKey(editor);
  if (!key) {
    if (active) apply(null);
    return;
  }
  const next = measure(key);
  if (!next) {
    if (active) apply(null);
    return;
  }
  if (!active || !sameTableHoverLayout(active, next)) apply(next);
}
