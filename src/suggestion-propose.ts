import {
  $getSelection,
  $isRangeSelection,
  type BaseSelection,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
} from 'lexical';
import { $readSelectedBlocks } from './block-commands.ts';
import { $isInCode } from './code-range.ts';
import {
  type SelectionOptions,
  selectionFrom,
  warnOld,
} from './deprecation.ts';
import { createEntityId } from './entity-id.ts';
import { $restoreRangeSelection, $selectedParts } from './selection-text.ts';
import {
  $proposeBlockDelete,
  $proposeBlockInsert,
  $proposeBlockReplace,
} from './suggestion-propose-block.ts';
import {
  $proposeInlineInsert,
  $proposeTextEdit,
  $replaceTextParts,
} from './suggestion-propose-text.ts';
import {
  $findBlockTarget,
  $findTextTarget,
  $isInsideSuggestion,
} from './suggestion-targets.ts';
import type { SuggestedEdit, SuggestionSummary } from './suggestion-types.ts';

function $proposeEdit(
  edit: SuggestedEdit,
  id: string
): SuggestionSummary | null {
  if (edit.type === 'insertBlock') return $proposeBlockInsert(edit, id);
  if (edit.type === 'deleteBlock') {
    const target = $findBlockTarget(edit.targetText);
    return target ? $proposeBlockDelete(target, id) : null;
  }
  if (edit.type === 'replaceBlock') return $proposeBlockReplace(edit, id);
  if (edit.type === 'insert')
    return $proposeInlineInsert(edit.afterText, id, edit.text);
  const target = $findTextTarget(edit.targetText);
  if (!target) return null;
  return $proposeTextEdit(edit, target, id);
}

export interface ProposeOptions {
  /** Start of the ids of edits that bring none. */
  idPrefix?: string;
}

/**
 * Puts changes into the text for somebody to accept or reject. An edit whose
 * `targetText` is not in the document is left out of the result.
 */
export function proposeEdits(
  editor: LexicalEditor,
  edits: readonly SuggestedEdit[],
  options?: ProposeOptions
): SuggestionSummary[];
/** @deprecated Pass `{ idPrefix }`. */
export function proposeEdits(
  editor: LexicalEditor,
  edits: readonly SuggestedEdit[],
  idPrefix: string
): SuggestionSummary[];
export function proposeEdits(
  editor: LexicalEditor,
  edits: readonly SuggestedEdit[],
  options: ProposeOptions | string = {}
): SuggestionSummary[] {
  if (typeof options === 'string') {
    warnOld(
      'proposeEdits(editor, edits, idPrefix)',
      'proposeEdits(editor, edits, { idPrefix })'
    );
    return proposeEdits(editor, edits, { idPrefix: options });
  }
  const { idPrefix = createEntityId('suggestion') } = options;
  if (!editor.isEditable() || edits.length === 0) return [];
  const summaries: SuggestionSummary[] = [];
  editor.update(
    () => {
      edits.forEach((edit, index) => {
        const summary = $proposeEdit(
          edit,
          edit.id ?? `${idPrefix}-${index + 1}`
        );
        if (summary) summaries.push(summary);
      });
    },
    { discrete: true, tag: 'heroui-editor:propose-diff' }
  );
  return summaries;
}

/**
 * Proposes new text for exactly the selected words, even when the same words
 * appear elsewhere. The selection has to stay inside one block.
 */
export function proposeSelectionEdit(
  editor: LexicalEditor,
  text: string,
  options?: SelectionOptions
): SuggestionSummary | null;
/** @deprecated Pass `{ selection }`. */
export function proposeSelectionEdit(
  editor: LexicalEditor,
  text: string,
  selection: BaseSelection | null
): SuggestionSummary | null;
export function proposeSelectionEdit(
  editor: LexicalEditor,
  text: string,
  options?: SelectionOptions | BaseSelection | null
): SuggestionSummary | null {
  if (!editor.isEditable()) return null;
  const selection = selectionFrom('proposeSelectionEdit', options);
  let summary: SuggestionSummary | null = null;
  editor.update(
    () => {
      const range = $restoreRangeSelection(selection ?? $getSelection());
      if (!$isRangeSelection(range) || range.isCollapsed()) return;
      const oldText = range.getTextContent();
      if (oldText === text || !$readSelectedBlocks().single) return;
      if (range.getNodes().some($isInsideSuggestion)) return;
      // The colors of code are written anew and would drop the marks.
      if (range.getNodes().some($isInCode)) return;
      const parts = $selectedParts(range);
      summary = $replaceTextParts(
        parts,
        createEntityId('suggestion'),
        oldText,
        text
      );
      // Behind the old words and, when there are some, the new ones.
      const removed = parts.at(-1)?.getParent();
      const last = text ? removed?.getNextSibling() : removed;
      last?.selectNext(0, 0);
    },
    { discrete: true, tag: HISTORY_PUSH_TAG }
  );
  return summary;
}
