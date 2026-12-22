import { $createTextNode, $getRoot } from 'lexical';
import { $createSuggestionBlockNode } from './suggestion-nodes.tsx';
import {
  insertBlockAfter,
  wrapBlockDelete,
} from './suggestion-propose-common.ts';
import {
  $findBlockTarget,
  $nodeHasSuggestion,
  $topLevelAncestor,
  type BlockTarget,
} from './suggestion-targets.ts';
import type { SuggestedEdit, SuggestionSummary } from './suggestion-types.ts';

export function $proposeBlockDelete(
  target: BlockTarget,
  id: string
): SuggestionSummary | null {
  if ($nodeHasSuggestion(target.block)) return null;
  const oldText = target.block.getTextContent();
  if (!wrapBlockDelete(target.block, id, 'delete')) return null;
  return {
    id,
    change: 'delete',
    scope: 'block',
    status: 'pending',
    oldText,
    newText: '',
    blockType: target.kind,
  };
}

export function $proposeBlockInsert(
  edit: Extract<SuggestedEdit, { type: 'insertBlock' }>,
  id: string
): SuggestionSummary | null {
  if (!edit.text) return null;
  const target = edit.afterText ? $findBlockTarget(edit.afterText) : undefined;
  if (edit.afterText && !target) return null;
  const node = $createSuggestionBlockNode({
    id,
    change: 'insert',
    blockType: edit.blockType,
  });
  node.append($createTextNode(edit.text));
  if (target) insertBlockAfter($topLevelAncestor(target.block), node);
  else $getRoot().append(node);
  return {
    id,
    change: 'insert',
    scope: 'block',
    status: 'pending',
    oldText: '',
    newText: edit.text,
    blockType: edit.blockType,
  };
}

export function $proposeBlockReplace(
  edit: Extract<SuggestedEdit, { type: 'replaceBlock' }>,
  id: string
): SuggestionSummary | null {
  const target = $findBlockTarget(edit.targetText);
  if (!target || $nodeHasSuggestion(target.block)) return null;
  const oldText = target.block.getTextContent();
  const blockType = edit.blockType ?? target.kind;
  if (oldText === edit.text && blockType === target.kind) return null;
  if (!wrapBlockDelete(target.block, id, 'replace')) return null;
  const node = $createSuggestionBlockNode({
    id,
    change: 'replace',
    blockType,
  });
  node.append($createTextNode(edit.text));
  insertBlockAfter($topLevelAncestor(target.block), node);
  return {
    id,
    change: 'replace',
    scope: 'block',
    status: 'pending',
    oldText,
    newText: edit.text,
    blockType,
  };
}
