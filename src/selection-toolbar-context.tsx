import type { LexicalEditor } from 'lexical';
import { createContext, useContext } from 'react';
import type { SelectionToolbarSide } from './selection-toolbar-geometry.ts';
import type { SelectionKind } from './use-selection-state.ts';

/** A code block takes no inline formatting; a range of cells takes no link. */
export interface SelectionTools {
  block: boolean;
  inline: boolean;
  color: boolean;
  align: boolean;
  link: boolean;
  comment: boolean;
  /** Several cells of a table. */
  cells: boolean;
  /** New text can be proposed for words inside one block. */
  suggest: boolean;
}

export function selectionTools(
  kind: SelectionKind,
  comments: boolean,
  singleBlock: boolean
): SelectionTools {
  const text = kind === 'text';
  const inline = text || kind === 'cells';
  return {
    block: text || kind === 'code',
    inline,
    color: inline,
    align: inline,
    link: text,
    comment: text && comments,
    cells: kind === 'cells',
    suggest: text && singleBlock,
  };
}

export interface SelectionToolbarState {
  editor: LexicalEditor;
  isOpen: boolean;
  side: SelectionToolbarSide;
  /** Room for the toolbar in pixels. Drop controls when it is short. */
  availableWidth: number;
  /** Actions that make sense for the current selection. */
  can: SelectionTools;
  commentAuthor?: string;
  /** Replace the buttons with the link field. */
  openLink: () => void;
  /** Replace the buttons with the comment field. */
  openComment: () => void;
  /** Replace the buttons with a field that proposes new text. */
  openSuggestion: () => void;
  /** Move focus back to the text; the selection stays. */
  returnToEditor: () => void;
}

export const StateContext = createContext<SelectionToolbarState | null>(null);

/** State and actions of the surrounding `SelectionToolbar`. */
export function useSelectionToolbar(): SelectionToolbarState {
  const state = useContext(StateContext);
  if (!state)
    throw new Error('useSelectionToolbar must run inside SelectionToolbar.');
  return state;
}
