import { $isListNode } from '@lexical/list';
import {
  $createParagraphNode,
  $getNodeByKey,
  $getRoot,
  $isElementNode,
  $isRootNode,
  type ElementNode,
  type LexicalEditor,
  type NodeKey,
} from 'lexical';
import { $unwrapElement, $walkNodes } from './selection-text.ts';
import { materializeBlockNode } from './suggestion-materialize.ts';
import {
  $isSuggestionBlockNode,
  $isSuggestionMarkNode,
  type SuggestionBlockNode,
  type SuggestionMarkNode,
} from './suggestion-nodes.tsx';
import { $blockKind } from './suggestion-targets.ts';
import type { SuggestionSummary } from './suggestion-types.ts';

interface PendingAccumulator {
  order: string[];
  byId: Map<string, SuggestionSummary>;
}

function summaryFor(
  acc: PendingAccumulator,
  id: string,
  change: SuggestionSummary['change'],
  scope: SuggestionSummary['scope']
): SuggestionSummary {
  let summary = acc.byId.get(id);
  if (!summary) {
    summary = {
      id,
      change,
      scope,
      status: 'pending',
      oldText: '',
      newText: '',
    };
    acc.byId.set(id, summary);
    acc.order.push(id);
  }
  return summary;
}

/** Pending suggestion summaries in document order. Must run inside a read. */
export function $readPendingSuggestions(): SuggestionSummary[] {
  const acc: PendingAccumulator = { order: [], byId: new Map() };
  $walkNodes($getRoot(), (node) => {
    if ($isSuggestionMarkNode(node)) {
      const summary = summaryFor(
        acc,
        node.getSuggestionId(),
        node.getChange(),
        node.getScope()
      );
      if (node.getRole() === 'delete') summary.oldText += node.getTextContent();
      else summary.newText += node.getTextContent();
    } else if ($isSuggestionBlockNode(node)) {
      const summary = summaryFor(
        acc,
        node.getSuggestionId(),
        node.getChange(),
        'block'
      );
      summary.newText += node.getTextContent();
      summary.blockType = node.getBlockType();
    }
  });
  return acc.order
    .map((id) => acc.byId.get(id))
    .filter((item): item is SuggestionSummary => Boolean(item));
}

export function getPendingSuggestions(
  editor: LexicalEditor
): SuggestionSummary[] {
  return editor.getEditorState().read($readPendingSuggestions);
}

function blockOfMarker(mark: SuggestionMarkNode): ElementNode | null {
  let current = mark.getParent();
  while (current) {
    if ($isElementNode(current) && $blockKind(current)) return current;
    current = current.getParent();
  }
  return null;
}

function cleanupEmptyBlocks(keys: Set<NodeKey>) {
  for (const key of keys) {
    const block = $getNodeByKey(key);
    if (!$isElementNode(block) || !block.isAttached()) continue;
    if (block.getChildrenSize() > 0) continue;
    const parent = block.getParent();
    if (!parent) continue;
    if ($isListNode(parent)) {
      block.remove(true);
      if (parent.getChildrenSize() === 0) parent.remove(true);
    } else if ($isRootNode(parent)) {
      block.remove(true);
    }
  }
  const root = $getRoot();
  if (root.getChildrenSize() === 0) root.append($createParagraphNode());
}

interface CollectedSuggestion {
  marks: SuggestionMarkNode[];
  blocks: SuggestionBlockNode[];
}

function $collectSuggestion(id: string): CollectedSuggestion {
  const marks: SuggestionMarkNode[] = [];
  const blocks: SuggestionBlockNode[] = [];
  $walkNodes($getRoot(), (node) => {
    if ($isSuggestionMarkNode(node) && node.getSuggestionId() === id)
      marks.push(node);
    else if ($isSuggestionBlockNode(node) && node.getSuggestionId() === id)
      blocks.push(node);
  });
  return { marks, blocks };
}

function $resolveCollected(
  { marks, blocks }: CollectedSuggestion,
  accept: boolean
) {
  const emptyCandidates = new Set<NodeKey>();
  for (const mark of marks) {
    const keepContent = accept
      ? mark.getRole() === 'insert'
      : mark.getRole() === 'delete';
    if (keepContent) {
      $unwrapElement(mark);
      continue;
    }
    if (mark.getScope() === 'block' && accept) {
      const block = blockOfMarker(mark);
      if (block) emptyCandidates.add(block.getKey());
    }
    mark.remove();
  }
  for (const block of blocks) {
    if (accept) materializeBlockNode(block);
    else block.remove();
  }
  if (emptyCandidates.size > 0) cleanupEmptyBlocks(emptyCandidates);
}

function resolveById(
  editor: LexicalEditor,
  id: string,
  accept: boolean
): boolean {
  if (!editor.isEditable()) return false;
  let resolved = false;
  editor.update(
    () => {
      const collected = $collectSuggestion(id);
      if (collected.marks.length === 0 && collected.blocks.length === 0) return;
      $resolveCollected(collected, accept);
      resolved = true;
    },
    {
      discrete: true,
      tag: accept
        ? 'heroui-editor:accept-suggestion'
        : 'heroui-editor:reject-suggestion',
    }
  );
  return resolved;
}

export function acceptSuggestion(editor: LexicalEditor, id: string): boolean {
  return resolveById(editor, id, true);
}

export function rejectSuggestion(editor: LexicalEditor, id: string): boolean {
  return resolveById(editor, id, false);
}

function resolveAll(editor: LexicalEditor, accept: boolean): number {
  if (!editor.isEditable()) return 0;
  const ids = editor
    .getEditorState()
    .read($readPendingSuggestions)
    .map((summary) => summary.id);
  if (ids.length === 0) return 0;
  let resolved = 0;
  editor.update(
    () => {
      for (const id of ids) {
        const collected = $collectSuggestion(id);
        if (collected.marks.length === 0 && collected.blocks.length === 0)
          continue;
        $resolveCollected(collected, accept);
        resolved += 1;
      }
    },
    {
      discrete: true,
      tag: accept ? 'heroui-editor:accept-all' : 'heroui-editor:reject-all',
    }
  );
  return resolved;
}

export function acceptAllSuggestions(editor: LexicalEditor): number {
  return resolveAll(editor, true);
}

export function rejectAllSuggestions(editor: LexicalEditor): number {
  return resolveAll(editor, false);
}

export const acceptAll = acceptAllSuggestions;
export const rejectAll = rejectAllSuggestions;
