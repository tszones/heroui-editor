import {
  $getSelection,
  $isRangeSelection,
  type BaseSelection,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
} from 'lexical';
import { $readSelectedBlocks } from './block-commands.ts';
import { createEntityId } from './comment-types.ts';
import {
  $restoreRangeSelection,
  $selectedTextParts,
} from './selection-text.ts';
import {
  $proposeBlockDelete,
  $proposeBlockInsert,
  $proposeBlockReplace,
} from './suggestion-propose-block.ts';
import {
  $proposeInlineDelete,
  $proposeInlineInsert,
  $proposeInlineReplace,
  $proposeTextEdit,
  $replaceTextParts,
} from './suggestion-propose-text.ts';
import {
  $findBlockTarget,
  $findTextTarget,
  $isInsideSuggestion,
} from './suggestion-targets.ts';
import type {
  DiffEdit,
  DiffInput,
  SuggestionSummary,
} from './suggestion-types.ts';

function $proposeEdit(edit: DiffEdit, id: string): SuggestionSummary | null {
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

/** Applies structured edits as pending suggestions, one id per edit. */
export function proposeEdits(
  editor: LexicalEditor,
  edits: DiffEdit[],
  idPrefix = createEntityId('suggestion')
): SuggestionSummary[] {
  if (!editor.isEditable() || edits.length === 0) return [];
  const summaries: SuggestionSummary[] = [];
  editor.update(
    () => {
      edits.forEach((edit, index) => {
        const summary = $proposeEdit(edit, `${idPrefix}-${index + 1}`);
        if (summary) summaries.push(summary);
      });
    },
    { discrete: true, tag: 'heroui-editor:propose-diff' }
  );
  return summaries;
}

function $proposeTextInput(
  input: Extract<DiffInput, { oldText: string }>,
  id: string
): SuggestionSummary | null {
  if (input.scope === 'block') {
    const target = $findBlockTarget(input.oldText);
    if (!target) return null;
    if (input.newText === '') return $proposeBlockDelete(target, id);
    return $proposeBlockReplace(
      {
        type: 'replaceBlock',
        targetText: input.oldText,
        text: input.newText,
        blockType: input.blockType,
      },
      id
    );
  }
  const target = $findTextTarget(input.oldText);
  if (!target) return null;
  return input.newText === ''
    ? $proposeInlineDelete(target, id)
    : $proposeInlineReplace(target, id, input.newText);
}

/** Proposes a diff from old/new text or a structured edit list. */
export function proposeDiff(
  editor: LexicalEditor,
  input: DiffInput
): SuggestionSummary[] {
  if (!editor.isEditable()) return [];
  if ('edits' in input)
    return proposeEdits(editor, input.edits, input.idPrefix);
  const id = input.id ?? createEntityId('suggestion');
  let summary: SuggestionSummary | null = null;
  editor.update(
    () => {
      summary = $proposeTextInput(input, id);
    },
    { discrete: true, tag: 'heroui-editor:propose-diff' }
  );
  return summary ? [summary] : [];
}

/**
 * Proposes new text for exactly the selected words, even when the same words
 * appear elsewhere. The selection has to stay inside one block.
 */
export function proposeSelectionEdit(
  editor: LexicalEditor,
  text: string,
  selection?: BaseSelection | null
): SuggestionSummary | null {
  if (!editor.isEditable()) return null;
  let summary: SuggestionSummary | null = null;
  editor.update(
    () => {
      const range = $restoreRangeSelection(selection ?? $getSelection());
      if (!$isRangeSelection(range) || range.isCollapsed()) return;
      const oldText = range.getTextContent();
      if (oldText === text || !$readSelectedBlocks().single) return;
      if (range.getNodes().some($isInsideSuggestion)) return;
      const parts = $selectedTextParts(range);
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
