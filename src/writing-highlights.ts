import { $isCodeNode } from '@lexical/code';
import { $isLinkNode } from '@lexical/link';
import {
  $getRoot,
  $isElementNode,
  $isTextNode,
  type LexicalEditor,
  type LexicalNode,
  type TextNode,
} from 'lexical';
import { measureText } from './document-stats.ts';
import { $matchRange, addHighlights } from './find-highlights.ts';
import { $matchText, type TextMatch } from './find-text.ts';

function prose(node: TextNode) {
  return (
    !node.hasFormat('code') &&
    !node
      .getParents()
      .some((parent) => $isCodeNode(parent) || $isLinkNode(parent))
  );
}

/** Leave Markdown source and text entities intact, including when a host saves JSON. */
export function $writingPatterns() {
  return {
    topics: $matchText(
      /(?<![\p{L}\p{M}\p{N}_/#])#[\p{L}\p{N}_][\p{L}\p{N}\p{M}_]*/gu,
      prose
    ),
    placeholders: $matchText(
      /(?<!!|\\)\[(?![xX ]?\])[^[\]\r\n]+\](?!\()/gu,
      prose
    ),
  };
}

/** Map a grapheme boundary back to the text leaves, skipping non-text decorations. */
export function $overflowMatches(limit: number): TextMatch[] {
  const parts: TextMatch['parts'] = [];
  let text = '';
  function visit(node: LexicalNode) {
    if ($isElementNode(node)) {
      for (const child of node.getChildren()) visit(child);
      if (!node.isInline()) text += '\n';
      return;
    }
    const from = text.length;
    text += node.getTextContent();
    if ($isTextNode(node))
      parts.push({ key: node.getKey(), from, to: text.length });
  }
  visit($getRoot());
  const { cutoff } = measureText(text, limit);
  return parts
    .filter(({ to }) => to > cutoff)
    .map(({ key, from, to }) => ({
      start: Math.max(from, cutoff),
      parts: [{ key, from: Math.max(0, cutoff - from), to: to - from }],
    }));
}

export function watchWritingHighlights(
  editor: LexicalEditor,
  patterns: boolean,
  limit?: number
) {
  if ((!patterns && limit === undefined) || !globalThis.CSS?.highlights) return;
  const clear: Array<() => void> = [];
  const reset = () => {
    for (const remove of clear.splice(0)) remove();
  };
  const paint = (name: string, matches: TextMatch[], priority: number) => {
    const ranges = matches
      .map((m) => $matchRange(editor, m))
      .filter((r) => r !== null);
    clear.push(addHighlights(name, ranges, priority));
  };
  const refresh = () => {
    reset();
    editor.getEditorState().read(() => {
      if (patterns) {
        const { topics, placeholders } = $writingPatterns();
        paint('heroui-topic', topics, -2);
        paint('heroui-placeholder', placeholders, -2);
      }
      if (limit !== undefined)
        paint('heroui-overflow', $overflowMatches(limit), -1);
    });
  };
  refresh();
  const unregister = editor.registerUpdateListener(
    ({ dirtyElements, dirtyLeaves }) => {
      if (dirtyElements.size || dirtyLeaves.size) refresh();
    }
  );
  return () => {
    unregister();
    reset();
  };
}
