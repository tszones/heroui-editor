import { $isCodeNode } from '@lexical/code';
import { $isLinkNode } from '@lexical/link';
import {
  $generateNodesFromMarkdownString,
  type Transformer,
} from '@lexical/markdown';
import {
  $addUpdateTag,
  $caretFromPoint,
  $findMatchingParent,
  $getSelection,
  $insertNodeToNearestRootAtCaret,
  $isDecoratorNode,
  $isParagraphNode,
  $isRangeSelection,
  $isTextNode,
  $setSelection,
  COMMAND_PRIORITY_LOW,
  type LexicalEditor,
  type LexicalNode,
  PASTE_COMMAND,
  PASTE_TAG,
  type RangeSelection,
  SELECTION_INSERT_CLIPBOARD_NODES_COMMAND,
} from 'lexical';
import { externalClipboardData } from './link-paste.ts';

// Skip plain prose before parsing. The resulting nodes decide whether to take over.
const MARKERS = /[*_`|#>]|\[|~~|==|\$\$|\\\(|^[ \t]*(?:---|[-+]\s|\d+\.\s)/m;

function hasFormatting(node: LexicalNode) {
  return (
    !$isParagraphNode(node) ||
    node
      .getChildren()
      .some(
        (child) =>
          $isLinkNode(child) ||
          $isDecoratorNode(child) ||
          ($isTextNode(child) && child.getFormat() !== 0)
      )
  );
}

function $insertFragment(
  editor: LexicalEditor,
  selection: RangeSelection,
  nodes: LexicalNode[]
) {
  // Let the table extension paste into existing cells before inserting blocks.
  if (
    editor.dispatchCommand(SELECTION_INSERT_CLIPBOARD_NODES_COMMAND, {
      nodes,
      selection,
    })
  )
    return;
  if (nodes.every($isParagraphNode)) {
    selection.insertNodes(nodes);
    return;
  }

  // A normal range insertion merges the first heading or code block into the
  // surrounding paragraph. Split once and keep structured blocks intact.
  if (!selection.isCollapsed()) selection.removeText();
  const caret = $insertNodeToNearestRootAtCaret(
    nodes[0],
    $caretFromPoint(selection.anchor, 'next'),
    { $shouldSplit: () => false, removeEmptyDestination: true }
  );
  caret.splice(0, nodes.slice(1));
  nodes.at(-1)?.selectEnd();
}

function $parseFragment(
  source: string,
  selection: RangeSelection,
  rules: Transformer[]
): LexicalNode[] {
  if (
    !MARKERS.test(source) ||
    selection.hasFormat('code') ||
    $findMatchingParent(selection.anchor.getNode(), $isCodeNode)
  )
    return [];

  // Cell and divider importers can move the selection while building the fragment.
  $setSelection(null);
  try {
    return $generateNodesFromMarkdownString(
      source.replace(/\r\n?/g, '\n'),
      rules
    );
  } catch {
    // A host node can reject an import. Leave the original paste available.
    return [];
  } finally {
    $setSelection(selection);
  }
}

export function registerMarkdownPaste(
  editor: LexicalEditor,
  rules: Transformer[]
) {
  return editor.registerCommand(
    PASTE_COMMAND,
    (event) => {
      if (!editor.isEditable()) return false;
      const data = externalClipboardData(event);
      if (!data) return false;
      const markdown = data.getData('text/markdown');
      if (!markdown && data.types.includes('text/html')) return false;
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) return false;

      const plain = data.getData('text/plain');
      const nodes = $parseFragment(markdown || plain, selection, rules);
      if (nodes.some(hasFormatting)) {
        $insertFragment(editor, selection, nodes);
      } else {
        // Lexical has no fallback for a clipboard containing only text/markdown.
        if (!markdown || plain || data.types.includes('text/html'))
          return false;
        selection.insertRawText(markdown);
      }
      $addUpdateTag(PASTE_TAG);
      event.preventDefault();
      return true;
    },
    COMMAND_PRIORITY_LOW
  );
}
