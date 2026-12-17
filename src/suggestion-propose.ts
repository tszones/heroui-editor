import type { LexicalEditor } from 'lexical';
import { createEntityId } from './comment-types.ts';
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
} from './suggestion-propose-text.ts';
import { $findBlockTarget, $findTextTarget } from './suggestion-targets.ts';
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
