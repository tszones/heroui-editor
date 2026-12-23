import { $generateHtmlFromNodes } from '@lexical/html';
import { $isListItemNode, $isListNode } from '@lexical/list';
import {
  $getRoot,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
  type SerializedEditorState,
  type SerializedElementNode,
  type SerializedLexicalNode,
} from 'lexical';
import { $pieceOf } from './block-place.ts';
import { $blocksByKey, $listBlocks } from './block-tree.ts';
import { readDocumentParts } from './document-parts-store.ts';

/** Clipboard formats by MIME type. */
export type ClipboardFormats = Record<string, string>;

/**
 * Tells whole blocks from selected text, which can hold the same paragraphs.
 * It is part of the HTML, because some clipboards drop custom formats.
 */
export const WHOLE_BLOCKS = '<!--heroui-editor-blocks-->';

export const holdsWholeBlocks = (data: DataTransfer): boolean =>
  data.getData('text/html').includes(WHOLE_BLOCKS);

const childrenOf = (node: SerializedLexicalNode) =>
  (node as SerializedElementNode).children;

/** The JSON of a node, found by its position in the saved document. */
function $savedNode(
  root: SerializedLexicalNode,
  node: LexicalNode
): SerializedLexicalNode {
  const parent = node.getParent();
  if (!parent) return root;
  return childrenOf($savedNode(root, parent))[node.getIndexWithinParent()];
}

/** Items from one list go into one list again, so they keep their markers. */
function $savedBlocks(
  state: SerializedEditorState,
  keys: Iterable<NodeKey>
): SerializedLexicalNode[] {
  const saved: SerializedLexicalNode[] = [];
  let list: { type: string; items: SerializedLexicalNode[] } | null = null;
  for (const block of $blocksByKey(keys)) {
    const { nested } = $pieceOf(block);
    const nodes = [block, ...nested].map((node) =>
      $savedNode(state.root, node)
    );
    const parent = block.getParent();
    if (!$isListItemNode(block) || !$isListNode(parent)) {
      list = null;
      saved.push(...nodes);
      continue;
    }
    if (list?.type !== parent.getListType()) {
      list = { type: parent.getListType(), items: [] };
      const container = {
        ...$savedNode(state.root, parent),
        // The numbers go on from where they were when the list is copied whole.
        start: block.is($listBlocks(parent)[0]) ? parent.getStart() : 1,
        children: list.items,
      };
      saved.push(container);
    }
    list.items.push(...nodes);
  }
  return saved;
}

/** The blocks in Lexical's saved format. */
export function readBlocksJson(
  editor: LexicalEditor,
  keys: Iterable<NodeKey>
): SerializedLexicalNode[] {
  const state = editor.getEditorState();
  const json = state.toJSON();
  return state.read(() => $savedBlocks(json, keys));
}

/** Rich text, plain text and Lexical's own format, as for a copied selection. */
export function readBlockClipboard(
  editor: LexicalEditor,
  keys: Iterable<NodeKey>
): ClipboardFormats {
  const nodes = readBlocksJson(editor, keys);
  const count = [...keys].length;
  const { root } = editor.getEditorState().toJSON();
  const fragment = editor.parseEditorState({
    root: { ...root, children: nodes },
  });
  const [html, text] = fragment.read(
    () => [$generateHtmlFromNodes(editor, null), $getRoot().getTextContent()],
    { editor }
  );
  // On the way since somebody touched the editor. Until then, as Lexical does.
  const parts = readDocumentParts();
  return {
    'application/x-lexical-editor': JSON.stringify({
      namespace: editor._config.namespace,
      nodes,
    }),
    'text/html': WHOLE_BLOCKS + (parts?.portableHtml(editor, html) ?? html),
    // One block is copied as it reads.
    'text/plain':
      (count > 1 ? parts?.nodesMarkdown(editor, nodes) : null) ?? text,
  };
}

/**
 * Writes to the clipboard outside a copy event, for example from a menu. The
 * Clipboard API takes no custom formats, so this answers a copy event itself.
 */
export function writeClipboard(
  document: Document,
  formats: ClipboardFormats
): boolean {
  const selection = document.getSelection();
  const ranges = Array.from({ length: selection?.rangeCount ?? 0 }, (_, i) =>
    selection?.getRangeAt(i)
  );
  // Browsers only copy when something is selected.
  const carrier = document.createElement('span');
  carrier.textContent = '#';
  carrier.setAttribute('aria-hidden', 'true');
  carrier.style.cssText =
    'position:fixed;inset:0 auto auto 0;opacity:0;pointer-events:none;user-select:text';
  document.body.appendChild(carrier);
  let written = false;
  const answer = (event: ClipboardEvent) => {
    if (!event.clipboardData) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    for (const [type, value] of Object.entries(formats))
      event.clipboardData.setData(type, value);
    written = true;
  };
  document.addEventListener('copy', answer, { capture: true });
  selection?.selectAllChildren(carrier);
  document.execCommand('copy');
  document.removeEventListener('copy', answer, { capture: true });
  carrier.remove();
  selection?.removeAllRanges();
  for (const range of ranges) if (range) selection?.addRange(range);
  return written;
}

export function copyBlocks(
  editor: LexicalEditor,
  keys: Iterable<NodeKey>
): boolean {
  const document = editor.getRootElement()?.ownerDocument;
  return document
    ? writeClipboard(document, readBlockClipboard(editor, keys))
    : false;
}
