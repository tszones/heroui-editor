import { $isTextNode, type LexicalNode } from 'lexical';
import { $partsInOffsets } from './selection-text.ts';
import {
  $insertAfterTextEnd,
  insertMark,
  wrapDelete,
} from './suggestion-propose-common.ts';
import {
  $findTextTarget,
  $textOverlapsSuggestion,
  type TextTarget,
} from './suggestion-targets.ts';
import type { SuggestedEdit, SuggestionSummary } from './suggestion-types.ts';

export function $proposeInlineReplace(
  target: TextTarget,
  id: string,
  text: string
): SuggestionSummary | null {
  if ($textOverlapsSuggestion(target.block, target.start, target.end))
    return null;
  const oldText = target.block.getTextContent().slice(target.start, target.end);
  if (oldText === text) return null;
  const parts = $partsInOffsets(target.block, target.start, target.end);
  return $replaceTextParts(parts, id, oldText, text);
}

/** Marks the parts as deleted and puts the new text right after them. */
export function $replaceTextParts(
  parts: LexicalNode[],
  id: string,
  oldText: string,
  text: string
): SuggestionSummary | null {
  if (parts.length === 0) return null;
  const inserts = text
    ? insertMark(id, 'replace', 'text', text, parts.find($isTextNode))
    : null;
  const deletes = wrapDelete(parts, id, 'replace', 'text');
  if (inserts) deletes.at(-1)?.insertAfter(inserts);
  return {
    id,
    change: 'replace',
    scope: 'text',
    status: 'pending',
    oldText,
    newText: text,
  };
}

export function $proposeInlineDelete(
  target: TextTarget,
  id: string
): SuggestionSummary | null {
  if ($textOverlapsSuggestion(target.block, target.start, target.end))
    return null;
  const oldText = target.block.getTextContent().slice(target.start, target.end);
  const parts = $partsInOffsets(target.block, target.start, target.end);
  if (parts.length === 0) return null;
  wrapDelete(parts, id, 'delete', 'text');
  return {
    id,
    change: 'delete',
    scope: 'text',
    status: 'pending',
    oldText,
    newText: '',
  };
}

export function $proposeInlineInsert(
  afterText: string,
  id: string,
  text: string
): SuggestionSummary | null {
  if (!text) return null;
  const target = $findTextTarget(afterText);
  if (!target) return null;
  if ($textOverlapsSuggestion(target.block, target.start, target.end))
    return null;
  $insertAfterTextEnd(
    target.block,
    target.end,
    insertMark(id, 'insert', 'text', text)
  );
  return {
    id,
    change: 'insert',
    scope: 'text',
    status: 'pending',
    oldText: '',
    newText: text,
  };
}

export function $proposeTextEdit(
  edit: Extract<SuggestedEdit, { type: 'delete' | 'replace' }>,
  target: TextTarget,
  id: string
): SuggestionSummary | null {
  return edit.type === 'delete'
    ? $proposeInlineDelete(target, id)
    : $proposeInlineReplace(target, id, edit.text);
}
